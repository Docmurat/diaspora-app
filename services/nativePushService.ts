// Пуш-уведомления В ПРИЛОЖЕНИИ (Веха 72). Сайт живёт на своём
// services/pushService.ts (Web Push, Веха 65) — его этот файл не трогает.
//
// Каналы по площадкам (почтальон один — функция send-push на сервере):
//   • Android из RuStore — RuStore Push SDK (этот файл, сейчас);
//   • iPhone из App Store — Apple (APNs), отдельной вехой;
//   • Android из Google Play — Google (FCM), отдельной вехой.
// Экраны зовут только общие функции ниже; новые каналы добавятся
// ветками внутри, без переделки экранов.
//
// Адрес устройства (токен) хранится в public.push_subscriptions с
// пометкой kind = 'rustore' (токен лежит в колонке endpoint). Записывает
// его функция базы register_push_token: один телефон — одна запись,
// за последним вошедшим (на общем телефоне пуши не уйдут прежнему).
//
// Библиотеку зовём напрямую через NativeModules — сам пакет
// react-native-rustore-push не импортируем: на сайте и на iPhone его
// родной части нет, и импорт уронил бы сборку.

import {
  NativeEventEmitter,
  NativeModules,
  PermissionsAndroid,
  Platform,
} from "react-native";

import { supabase } from "../lib/supabase";
import { getLanguage } from "./i18nService";

type RustoreModule = {
  createPushEmitter: () => void;
  getToken: () => Promise<string>;
  deleteToken: () => Promise<boolean>;
  checkPushAvailability: () => Promise<boolean | string>;
  offNativeErrorHandling: () => void;
};

function rustore(): RustoreModule | null {
  if (Platform.OS !== "android") return null;
  const mod = (NativeModules as any).RustorePush;
  return mod ? (mod as RustoreModule) : null;
}

// Есть ли в этом приложении хоть один канал пушей.
export function isNativePushAvailable(): boolean {
  return rustore() !== null;
}

let started = false;

async function saveToken(token: string): Promise<void> {
  if (!token) return;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return; // не вошли — записывать некому

  const { error } = await supabase.rpc("register_push_token", {
    p_kind: "rustore",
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
  if (!mod) return;
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return;

    startOnce(mod);

    // RuStore нет на телефоне (или нет его разрешений) — пушей не будет.
    const available = await mod.checkPushAvailability();
    if (available !== true) return;

    await askPermission();

    const token = await mod.getToken();
    if (token) await saveToken(token);
  } catch {
    // тихо
  }
}

// Выход из аккаунта: просим RuStore выдать телефону НОВЫЙ адрес. Старый
// умирает — запись о нём в базе почтальон удалит сам при первой
// неудачной доставке (ответ 404), а прежний участник пушей больше не
// получит. Свою запись после выхода стереть уже нельзя (нет входа).
export async function dropNativePushOnLogout(): Promise<void> {
  const mod = rustore();
  if (!mod) return;
  try {
    await mod.deleteToken();
  } catch {
    // не страшно
  }
}

