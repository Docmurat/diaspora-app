// Пуш-уведомления В ПРИЛОЖЕНИИ (Веха 72). Сайт живёт на своём
// services/pushService.ts (Web Push, Веха 65) — его этот файл не трогает.
//
// Каналы по площадкам (почтальон один — функция send-push на сервере):
//   • Android из RuStore — RuStore Push SDK (Веха 72);
//   • Android из Google Play — Google FCM через expo-notifications
//     (Веха 78): в этой сборке нет модуля RuStore, зато есть модуль
//     уведомлений Expo и файл Firebase (google-services.json);
//   • iPhone из App Store — Apple (APNs), отдельной вехой.
// Какой канал — решается НА ТЕЛЕФОНЕ по тому, какие модули есть в
// сборке (а не по настройкам): обновления по воздуху одни на обе версии.
// Экраны зовут только общие функции ниже; новые каналы добавятся
// ветками внутри, без переделки экранов.
//
// Адрес устройства (токен) хранится в public.push_subscriptions с
// пометкой kind = 'rustore' или 'fcm' (токен лежит в колонке endpoint). Записывает
// его функция базы register_push_token: один телефон — одна запись,
// за последним вошедшим (на общем телефоне пуши не уйдут прежнему).
//
// Библиотеку зовём напрямую через NativeModules — сам пакет
// react-native-rustore-push не импортируем: на сайте и на iPhone его
// родной части нет, и импорт уронил бы сборку.
// expo-notifications подгружаем ТОЛЬКО когда его родная часть есть в
// сборке (require внутри функции): в старых сборках (версия 4) её нет,
// а обновление по воздуху приходит и туда — обычный import уронил бы
// приложение при запуске.

import { requireOptionalNativeModule } from "expo";
import {
  NativeEventEmitter,
  NativeModules,
  PermissionsAndroid,
  Platform,
} from "react-native";

import { withTimeout } from "../lib/offline";
import { supabase } from "../lib/supabase";
import { getLanguage } from "./i18nService";

type RustoreModule = {
  createPushEmitter: () => void;
  getToken: () => Promise<string>;
  deleteToken: () => Promise<boolean>;
  checkPushAvailability: () => Promise<boolean | string>;
  offNativeErrorHandling: () => void;
  getLogs?: () => Promise<string>; // есть со сборки 4 (Веха 72)
};

function rustore(): RustoreModule | null {
  if (Platform.OS !== "android") return null;
  const mod = (NativeModules as any).RustorePush;
  return mod ? (mod as RustoreModule) : null;
}

// ── Google FCM (Веха 78): сборка для Google Play ─────────────────────
// Канал уведомлений «Минги-Тау» с баннером сверху. ID менять ТОЛЬКО
// вместе с FCM_CHANNEL_ID в supabase/functions/send-push/index.ts
// (важность канала Android запоминает навсегда — новая важность = новый ID).
export const FCM_CHANNEL_ID = "mingi-default";

let notificationsLib: any = null;

// Модуль уведомлений Expo — только в сборке Android без RuStore и только
// если его родная часть есть в этой сборке.
function fcm(): any | null {
  if (Platform.OS !== "android") return null;
  if (rustore()) return null; // версия из RuStore — свой канал
  if (!requireOptionalNativeModule("ExpoPushTokenManager")) return null;
  if (!notificationsLib) {
    try {
      notificationsLib = require("expo-notifications");
    } catch {
      return null;
    }
  }
  return notificationsLib;
}

// Есть ли в этом приложении хоть один канал пушей.
export function isNativePushAvailable(): boolean {
  return rustore() !== null || fcm() !== null;
}

let started = false;

// ── Состояние для Настроек (диагностика, Веха 72) ─────────────────────
// Последний итог попытки включить пуши: на каком шаге остановились и
// что ответил RuStore. Показывается строкой в Настройках (только Android).
let statusText = "ещё не проверяли";
const statusListeners = new Set<() => void>();

function setStatus(text: string): void {
  statusText = text;
  statusListeners.forEach((fn) => fn());
}

export function getNativePushStatus(): string {
  return statusText;
}

export function subscribeNativePushStatus(fn: () => void): () => void {
  statusListeners.add(fn);
  return () => {
    statusListeners.delete(fn);
  };
}

function errText(e: unknown): string {
  const msg =
    e && typeof e === "object" && "message" in e
      ? String((e as any).message)
      : String(e);
  return msg.slice(0, 160);
}

async function saveToken(
  token: string,
  kind: "rustore" | "fcm" = "rustore",
): Promise<void> {
  if (!token) return;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return; // не вошли — записывать некому

  const { error } = await supabase.rpc("register_push_token", {
    p_kind: kind,
    p_token: token,
    p_lang: getLanguage(),
    p_device: `android ${String(Platform.Version)}`,
  });
  if (error) throw new Error(error.message);
}

// Разрешение на показ уведомлений: на Android 13+ его надо спросить.
// Отказ не ошибка — просто пуши не будут видны, пока человек сам не
// включит их в настройках телефона.
async function askPermission(): Promise<void> {
  if (Platform.OS !== "android") return;
  if (Number(Platform.Version) < 33) return;
  try {
    const perm = (PermissionsAndroid.PERMISSIONS as any).POST_NOTIFICATIONS ||
      "android.permission.POST_NOTIFICATIONS";
    const already = await PermissionsAndroid.check(perm);
    if (!already) await PermissionsAndroid.request(perm);
  } catch {
    // не страшно
  }
}

// Один раз за запуск: подписываемся на смену токена от RuStore.
function startOnce(mod: RustoreModule): void {
  if (started) return;
  started = true;

  // Без этого библиотека на телефоне без RuStore показывала бы своё
  // окно «установите RuStore» при каждом запуске — нам такое не нужно.
  try {
    mod.offNativeErrorHandling();
  } catch {}

  try {
    mod.createPushEmitter();
    const emitter = new NativeEventEmitter(NativeModules.RustorePush);
    emitter.addListener("ON_NEW_TOKEN", (e: any) => {
      const token = e && typeof e.token === "string" ? e.token : "";
      if (token) saveToken(token).catch(() => {});
    });
  } catch {
    // тихо: пуши никогда не мешают работе приложения
  }
}

// Включить пуши на этом телефоне и записать адрес в базу. Зовётся при
// старте, при входе и при смене языка (components/PushBridge.tsx).
// Всё тихо: любая неудача просто оставляет телефон без пушей.
export async function syncNativePush(): Promise<void> {
  const mod = rustore();
  if (!mod) {
    if (fcm()) {
      await syncFcmPush();
      return;
    }
    if (Platform.OS === "android") {
      setStatus("в этой версии приложения нет модуля пушей — нужна новая версия приложения");
    }
    return;
  }
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      setStatus("нет входа в аккаунт");
      return;
    }

    startOnce(mod);

    setStatus("проверяю RuStore…");
    let available: boolean | string;
    try {
      available = await withTimeout(mod.checkPushAvailability(), 20000);
    } catch (e) {
      setStatus("RuStore не ответил: " + errText(e));
      return;
    }
    // RuStore нет на телефоне (или нет его разрешений) — пушей не будет.
    if (available !== true) {
      setStatus(
        "RuStore недоступен: " +
          (typeof available === "string" && available
            ? available.slice(0, 160)
            : "нет ответа") +
          ". Проверьте: RuStore установлен, вход в нём выполнен, ему разрешена работа в фоне.",
      );
      return;
    }

    await askPermission();

    setStatus("получаю адрес телефона…");
    let token = "";
    try {
      token = await withTimeout(mod.getToken(), 45000);
    } catch (e) {
      setStatus("RuStore не выдал адрес телефона: " + errText(e));
      return;
    }
    if (!token) {
      setStatus("RuStore вернул пустой адрес телефона");
      return;
    }

    setStatus("записываю адрес на сервер…");
    try {
      await saveToken(token);
    } catch (e) {
      setStatus("сервер не принял адрес: " + errText(e));
      return;
    }
    setStatus("включены ✓ (адрес …" + token.slice(-6) + ")");
  } catch (e) {
    setStatus("ошибка: " + errText(e));
  }
}

// ── Google FCM: включение, смена адреса, нажатие на пуш ──────────────

let fcmStarted = false;

// Один раз за запуск: Google может сменить адрес телефона — записываем новый.
function startFcmOnce(N: any): void {
  if (fcmStarted) return;
  fcmStarted = true;
  try {
    N.addPushTokenListener((t: any) => {
      const token = t && typeof t.data === "string" ? t.data : "";
      if (token) saveToken(token, "fcm").catch(() => {});
    });
  } catch {
    // тихо
  }
}

async function syncFcmPush(): Promise<void> {
  const N = fcm();
  if (!N) return;
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      setStatus("нет входа в аккаунт");
      return;
    }

    startFcmOnce(N);

    // Канал — ДО вопроса о разрешении: на Android 13+ окно разрешения
    // появляется только когда у приложения есть хоть один канал.
    try {
      await N.setNotificationChannelAsync(FCM_CHANNEL_ID, {
        name: "Минги-Тау",
        importance: N.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#69B78D",
      });
    } catch {
      // без своего канала пуш покажется в запасном «Прочее»
    }

    let denied = false;
    try {
      const current = await N.getPermissionsAsync();
      if (!current.granted) {
        const asked = await N.requestPermissionsAsync();
        denied = !asked.granted;
      }
    } catch {
      // не страшно
    }

    setStatus("получаю адрес телефона у Google…");
    let token = "";
    try {
      const t = await withTimeout(N.getDevicePushTokenAsync(), 45000);
      token = t && typeof (t as any).data === "string" ? (t as any).data : "";
    } catch (e) {
      setStatus("Google не выдал адрес телефона: " + errText(e));
      return;
    }
    if (!token) {
      setStatus("Google вернул пустой адрес телефона");
      return;
    }

    setStatus("записываю адрес на сервер…");
    try {
      await saveToken(token, "fcm");
    } catch (e) {
      setStatus("сервер не принял адрес: " + errText(e));
      return;
    }
    setStatus(
      denied
        ? "адрес записан, но показ уведомлений запрещён в настройках телефона (Google, …" +
            token.slice(-6) + ")"
        : "включены ✓ (Google, адрес …" + token.slice(-6) + ")",
    );
  } catch (e) {
    setStatus("ошибка: " + errText(e));
  }
}

// Ссылка из нажатого пуша Google (её кладёт почтальон send-push в
// body.link). Только наши внутренние ссылки, начинающиеся с «/».
function linkFromResponse(response: any): string | null {
  const data = response?.notification?.request?.content?.data;
  const link = data && typeof data.link === "string" ? data.link : null;
  return link && link.startsWith("/") ? link : null;
}

const handledPushIds = new Set<string>();

function takeLink(response: any): string | null {
  const id = String(response?.notification?.request?.identifier ?? "");
  if (id && handledPushIds.has(id)) return null;
  if (id) handledPushIds.add(id);
  return linkFromResponse(response);
}

// Пуш, нажатием на который приложение было ЗАПУЩЕНО (холодный старт).
export async function getLaunchPushLink(): Promise<string | null> {
  const N = fcm();
  if (!N) return null;
  try {
    const response = await N.getLastNotificationResponseAsync();
    if (!response) return null;
    const link = takeLink(response);
    try {
      await N.clearLastNotificationResponseAsync();
    } catch {}
    return link;
  } catch {
    return null;
  }
}

// Нажатие на пуш, когда приложение уже запущено (в фоне или на экране).
export function subscribeNativePushOpen(
  onLink: (link: string) => void,
): () => void {
  const N = fcm();
  if (!N) return () => {};
  try {
    const sub = N.addNotificationResponseReceivedListener((response: any) => {
      const link = takeLink(response);
      if (link) onLink(link);
    });
    return () => {
      try {
        sub.remove();
      } catch {}
    };
  } catch {
    return () => {};
  }
}

// Журнал SDK RuStore (последние записи) — для кнопки в Настройках.
export async function getNativePushLogs(): Promise<string> {
  const mod = rustore();
  if (!mod) {
    return fcm()
      ? "версия из Google Play: журнал есть только у RuStore; итог — строкой выше"
      : "в этой версии приложения нет модуля RuStore";
  }
  if (!mod.getLogs) return "в этой версии приложения журнала нет — нужна новая сборка";
  try {
    const text = await mod.getLogs();
    return text && text.trim() ? text : "журнал пуст";
  } catch (e) {
    return "не удалось прочитать журнал: " + errText(e);
  }
}

// Выход из аккаунта: просим RuStore выдать телефону НОВЫЙ адрес. Старый
// умирает — запись о нём в базе почтальон удалит сам при первой
// неудачной доставке (ответ 404), а прежний участник пушей больше не
// получит. Свою запись после выхода стереть уже нельзя (нет входа).
export async function dropNativePushOnLogout(): Promise<void> {
  const mod = rustore();
  if (!mod) {
    // Google: тот же смысл — старый адрес телефона умирает, при
    // следующем входе Google выдаст новый.
    const N = fcm();
    if (N) {
      try {
        await N.unregisterForNotificationsAsync();
      } catch {}
    }
    return;
  }
  try {
    await mod.deleteToken();
  } catch {
    // не страшно
  }
}

