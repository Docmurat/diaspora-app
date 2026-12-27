import {
  Philosopher_400Regular,
  Philosopher_700Bold,
  useFonts,
} from "@expo-google-fonts/philosopher";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Tekmet } from "../components/mingi";
import { getMyProfile, softDeleteMyAccount } from "../services/profileService";
import { withTimeout } from "../lib/offline";
import { setLanguage, t, useLanguage } from "../services/i18nService";
import {
  disablePush,
  enablePush,
  getPushStatus,
  PushStatus,
} from "../services/pushService";
import {
  getNativePushLogs,
  getNativePushStatus,
  subscribeNativePushStatus,
  syncNativePush,
} from "../services/nativePushService";
import {
  canChooseSize,
  currentSize,
  saveSize,
  UiSize,
} from "../lib/uiScale";
import {
  C,
  barStyle,
  currentTheme,
  saveTheme,
  ThemeChoice,
} from "../lib/theme";
import { askTiltPermission, holoOn, saveHolo } from "../lib/shimmer";
import { resetTabGuides } from "../lib/tabGuides";
import { paintWindow } from "../lib/windowColor";
import { HoloEdge } from "../components/Shimmer";

const THEMES: ThemeChoice[] = ["light", "green", "black", "system"];

// Метка кода: видно, какая правка сейчас на экране. Менять вместе с
// каждым обновлением по воздуху (eas update).
const CODE_MARK = "28.12 — истории о Поиске и Стене";

// Кнопка «Обновить приложение» у ВСЕХ участников — на время проверки
// тестировщиками (решение владельца 25.12.2026). false — видна только
// владельцу. ⚠️ Перед открытым выпуском в магазинах решить, оставлять ли.
const UPDATE_BUTTON_FOR_ALL = true;

// expo-updates берём осторожно: на сайте и в Expo Go он не работает.
function getUpdates(): typeof import("expo-updates") | null {
  if (Platform.OS === "web") return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const updates = require("expo-updates");
    return updates?.isEnabled ? updates : null;
  } catch {
    return null;
  }
}

type UpdateState = "idle" | "checking" | "loading" | "latest" | "failed";

// Подпись под кнопкой. Владелец видит ещё и метку кода; участник — дату,
// чтобы мог назвать её в отзыве.
// ⚠️ Перевод пока здесь; карачаевский — от владельца, потом в словарь.
function describeUpdate(
  state: UpdateState,
  isOwner: boolean,
  lang: string,
): string {
  const L = (ru: string, en: string) => (lang === "en" ? en : ru);
  if (state === "checking") return L("Проверяем…", "Checking…");
  if (state === "loading") {
    return L(
      "Скачиваем. Приложение само перезапустится",
      "Downloading. The app will restart by itself",
    );
  }

  const updates = getUpdates();
  let version: string;
  if (!updates) {
    version = L("Режим проверки (Expo Go)", "Test mode (Expo Go)");
  } else if (updates.isEmbeddedLaunch || !updates.createdAt) {
    version = L("Версия из магазина", "Store version");
  } else {
    const d = updates.createdAt;
    const two = (n: number) => String(n).padStart(2, "0");
    const when = `${two(d.getDate())}.${two(d.getMonth() + 1)}, ${two(d.getHours())}:${two(d.getMinutes())}`;
    version = `${L("Обновление от", "Updated")} ${when}`;
  }
  if (isOwner) version = `${CODE_MARK}. ${version}`;

  if (state === "latest") {
    return `${L("У вас последняя версия", "You have the latest version")}. ${version}`;
  }
  if (state === "failed") {
    const why = isOwner
      ? "Не удалось проверить — включите VPN и нажмите ещё раз"
      : L(
          "Не удалось проверить. Попробуйте позже или через другую сеть",
          "Couldn't check. Try again later or on another network",
        );
    return `${why}. ${version}`;
  }
  return version;
}

type RowProps = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  hint?: string;
  danger?: boolean;
  onPress: () => void;
  last?: boolean;
};

function SettingsRow({ icon, label, hint, danger, onPress, last }: RowProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[styles.row, last && styles.rowLast]}
    >
      <Ionicons
        name={icon}
        size={20}
        color={danger ? C.dangerText : C.accent}
        style={styles.rowIcon}
      />

      <View style={styles.rowTextWrap}>
        <Text style={[styles.rowLabel, danger && styles.rowLabelDanger]}>
          {label}
        </Text>
        {!!hint && <Text style={styles.rowHint}>{hint}</Text>}
      </View>

      <Ionicons name="chevron-forward" size={18} color={C.iconIdle} />
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const lang = useLanguage(); // перерисовка при смене языка
  const insets = useSafeAreaInsets(); // «Назад» на одном уровне со всеми экранами
  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });

  // Удаление подтверждается вторым нажатием — так работает
  // одинаково и в браузере, и на телефоне.
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [guidesReset, setGuidesReset] = useState(false);

  // Пуш-уведомления (Веха 65): только в браузере. null — ещё выясняем.
  const [pushStatus, setPushStatus] = useState<PushStatus | null>(null);
  const [pushBusy, setPushBusy] = useState(false);

  useEffect(() => {
    if (Platform.OS !== "web") return;
    getPushStatus().then(setPushStatus);
  }, []);

  // Пуши в приложении Android (Веха 72): строка-диагностика. Нажатие —
  // ещё одна попытка включить (RuStore → адрес телефона → сервер).
  const nativePushStatus = useSyncExternalStore(
    subscribeNativePushStatus,
    getNativePushStatus,
    getNativePushStatus,
  );
  const [nativePushBusy, setNativePushBusy] = useState(false);
  // Блок пушей в приложении виден ТОЛЬКО владельцу — для разбора жалоб
  // «не приходят уведомления». Обычным участникам он не нужен: пуши
  // включаются сами, молча (components/PushBridge.tsx).
  const [isOwner, setIsOwner] = useState(false);
  // Голограмма — как тема: действует после перезапуска.
  const [holo, setHolo] = useState(holoOn);
  const handleHolo = async () => {
    if (!holo) await askTiltPermission();
    if (!saveHolo(!holo)) return;
    setHolo(!holo);
    if (Platform.OS === "web") {
      window.location.reload();
      return;
    }
    try {
      await getUpdates()?.reloadAsync();
    } catch {
      // подействует, когда приложение закроют и откроют
    }
  };
  useEffect(() => {
    if (Platform.OS !== "android") return;
    getMyProfile()
      .then((p) => setIsOwner(p?.role === "owner"))
      .catch(() => {});
  }, []);
  // Какое обновление стоит на телефоне; нажатие — проверить и поставить.
  const [updateState, setUpdateState] = useState<UpdateState>("idle");
  const handleCheckUpdate = async () => {
    if (updateState === "checking" || updateState === "loading") return;
    const updates = getUpdates();
    if (!updates) return;
    setUpdateState("checking");
    try {
      // Сервер обновлений может не отвечать — ждём не дольше 20 секунд.
      const found = await withTimeout(updates.checkForUpdateAsync(), 20000);
      if (!found.isAvailable) {
        setUpdateState("latest");
        return;
      }
      setUpdateState("loading");
      await withTimeout(updates.fetchUpdateAsync(), 120000);
      await updates.reloadAsync();
    } catch {
      setUpdateState("failed");
    }
  };

  // Новый размер действует после перезапуска: стили считаются один раз,
  // при старте. Перезапускаем сами; не вышло — просим человека.
  const [size, setSize] = useState<UiSize>(currentSize);
  const [sizeHint, setSizeHint] = useState("");
  const handleSize = async (next: UiSize) => {
    if (next === size) return;
    if (!saveSize(next)) {
      setSizeHint("post.error.action");
      return;
    }
    setSize(next);
    if (next === currentSize) {
      setSizeHint("");
      return;
    }
    setSizeHint("set.size.restart");
    try {
      await getUpdates()?.reloadAsync();
    } catch {
      // подсказка «закройте и откройте» уже на экране
    }
  };

  // Тема — так же, как размер: действует после перезапуска.
  const [theme, setTheme] = useState<ThemeChoice>(currentTheme);
  const [themeHint, setThemeHint] = useState("");
  const handleTheme = async (next: ThemeChoice) => {
    if (next === theme) return;
    if (!saveTheme(next)) {
      setThemeHint("post.error.action");
      return;
    }
    setTheme(next);
    if (next === currentTheme) {
      setThemeHint("");
      return;
    }
    if (Platform.OS === "web") {
      window.location.reload();
      return;
    }
    if (next === "light") paintWindow("#FFFFFF");
    setThemeHint("set.theme.restart");
    try {
      await getUpdates()?.reloadAsync();
    } catch {
      // подсказка «закройте и откройте» уже на экране
    }
  };

  const handleNativePushRetry = async () => {
    if (nativePushBusy) return;
    setNativePushBusy(true);
    try {
      await syncNativePush();
    } finally {
      setNativePushBusy(false);
    }
  };

  const handleNativePushLogs = async () => {
    const logs = await getNativePushLogs();
    // Последние строки — самые свежие; в окно влезает не всё.
    const tail = logs.split("\n").slice(-40).join("\n");
    Alert.alert("Журнал RuStore", tail);
  };

  const pushHintKey: Record<PushStatus, string> = {
    on: "set.push.on",
    off: "set.push.off",
    denied: "set.push.denied",
    needsInstall: "set.push.needsInstall",
    unsupported: "set.push.unsupported",
  };

  const handlePushToggle = async () => {
    if (pushBusy || pushStatus === null) return;
    try {
      setPushBusy(true);
      if (pushStatus === "on") {
        setPushStatus(await disablePush());
      } else if (pushStatus === "off") {
        setPushStatus(await enablePush());
      } else {
        // denied / needsInstall / unsupported: человек мог поменять
        // настройки браузера — просто перепроверяем состояние.
        setPushStatus(await getPushStatus());
      }
    } catch {
      setPushStatus(await getPushStatus().catch(() => "off" as PushStatus));
    } finally {
      setPushBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }

    if (busy) return;

    try {
      setBusy(true);
      await softDeleteMyAccount();
      router.replace("/profile-deleted" as any);
    } catch (e) {
      const message =
        e instanceof Error ? e.message : t("set.deleteError");
      Alert.alert(t("common.error"), message);
      setConfirmDelete(false);
    } finally {
      setBusy(false);
    }
  };

  if (!fontsLoaded) {
    return <View style={styles.screen} />;
  }

  return (
    <View style={styles.screen}>
      <StatusBar style={barStyle} />

      <ScrollView
        contentContainerStyle={[styles.container, { paddingTop: insets.top + 10 }]}
        showsVerticalScrollIndicator={false}
      >
        {Platform.OS === "web" && (
          <TouchableOpacity
            onPress={() => router.back()}
            activeOpacity={0.8}
            style={styles.backLink}
          >
            <Text style={styles.backLinkText}>{t("common.backArrow")}</Text>
          </TouchableOpacity>
        )}

        <Text style={styles.title}>{t("cab.menu.settings")}</Text>
        <Text style={styles.subtitle}>{t("common.brandCaps")}</Text>

        <Tekmet style={styles.tekmet} />

        <Text style={styles.blockLabel}>{t("set.block.language")}</Text>

        <View style={styles.sectionCard}>
          <HoloEdge of={styles.sectionCard} />
          <SettingsRow
            icon={lang === "ru" ? "radio-button-on" : "radio-button-off"}
            label="Русский"
            onPress={() => setLanguage("ru")}
          />

          <SettingsRow
            icon={lang === "en" ? "radio-button-on" : "radio-button-off"}
            label="English"
            onPress={() => setLanguage("en")}
          />

          <SettingsRow
            icon={lang === "kb" ? "radio-button-on" : "radio-button-off"}
            label="Къарачай тил"
            onPress={() => setLanguage("kb")}
            last
          />
        </View>

        {/* Тема (Веха 89): lib/theme.ts. */}
        <Text style={styles.blockLabel}>{t("set.block.theme")}</Text>

        <View style={styles.sectionCard}>
          <HoloEdge of={styles.sectionCard} />
          {THEMES.map((name, i) => (
            <SettingsRow
              key={name}
              icon={theme === name ? "radio-button-on" : "radio-button-off"}
              label={t(`set.theme.${name}`)}
              hint={theme === name && themeHint ? t(themeHint) : undefined}
              onPress={() => handleTheme(name)}
              last={i === THEMES.length - 1}
            />
          ))}
        </View>

        {/* Эффект голограммы (lib/shimmer.ts): всем, по умолчанию выключен. */}
        <Text style={styles.blockLabel}>{t("set.block.holo")}</Text>
        <View style={styles.sectionCard}>
          <HoloEdge of={styles.sectionCard} />
          <SettingsRow
            icon={holo ? "checkbox-outline" : "square-outline"}
            label={t("set.holo.tilt")}
            onPress={handleHolo}
            last
          />
        </View>

        {/* Размер текста и кнопок (27.12.2026): только на узких экранах
            Android, на остальных менять нечего (lib/uiScale.ts). */}
        {canChooseSize && (
          <>
            <Text style={styles.blockLabel}>{t("set.block.size")}</Text>

            <View style={styles.sectionCard}>
              <HoloEdge of={styles.sectionCard} />
              <SettingsRow
                icon={size === "normal" ? "radio-button-on" : "radio-button-off"}
                label={t("set.size.normal")}
                onPress={() => handleSize("normal")}
              />
              <SettingsRow
                icon={size === "large" ? "radio-button-on" : "radio-button-off"}
                label={t("set.size.large")}
                hint={sizeHint ? t(sizeHint) : undefined}
                onPress={() => handleSize("large")}
                last
              />
            </View>
          </>
        )}

        {/* Подсказки «как пользоваться вкладкой» (components/TabGuide.tsx) */}
        <Text style={styles.blockLabel}>{t("set.block.guides")}</Text>
        <View style={styles.sectionCard}>
          <HoloEdge of={styles.sectionCard} />
          <SettingsRow
            icon="bulb-outline"
            label={t("set.guides.label")}
            hint={t(guidesReset ? "set.guides.done" : "set.guides.hint")}
            onPress={() => {
              resetTabGuides();
              setGuidesReset(true);
            }}
            last
          />
        </View>

        {Platform.OS === "web" && pushStatus !== null && (
          <>
            <Text style={styles.blockLabel}>{t("set.block.push")}</Text>

            <View style={styles.sectionCard}>
              <HoloEdge of={styles.sectionCard} />
              <SettingsRow
                icon={
                  pushStatus === "on"
                    ? "notifications"
                    : pushStatus === "off"
                      ? "notifications-outline"
                      : "notifications-off-outline"
                }
                label={t("set.push.label")}
                hint={t(pushHintKey[pushStatus])}
                onPress={handlePushToggle}
                last
              />
            </View>
          </>
        )}

        {Platform.OS === "android" && (UPDATE_BUTTON_FOR_ALL || isOwner) && (
          <>
            <Text style={styles.blockLabel}>
              {lang === "en" ? "APP" : "ПРИЛОЖЕНИЕ"}
            </Text>
            <View style={styles.sectionCard}>
              <HoloEdge of={styles.sectionCard} />
              <SettingsRow
                icon="cloud-download-outline"
                label={lang === "en" ? "Update the app" : "Обновить приложение"}
                hint={describeUpdate(updateState, isOwner, lang)}
                onPress={handleCheckUpdate}
                last
              />
            </View>
          </>
        )}

        {Platform.OS === "android" && isOwner && (
          <>
            <Text style={styles.blockLabel}>ПУШИ (ВИДНО ТОЛЬКО ВЛАДЕЛЬЦУ)</Text>

            <View style={styles.sectionCard}>
              <HoloEdge of={styles.sectionCard} />
              <SettingsRow
                icon={
                  nativePushStatus.startsWith("включены")
                    ? "notifications"
                    : "notifications-outline"
                }
                label={t("set.push.label")}
                hint={nativePushBusy ? "проверяю…" : nativePushStatus}
                onPress={handleNativePushRetry}
              />
              <SettingsRow
                icon="document-text-outline"
                label="Журнал RuStore"
                hint="для проверки: что отвечает RuStore"
                onPress={handleNativePushLogs}
                last
              />
            </View>
          </>
        )}

        <Text style={styles.blockLabel}>{t("set.block.login")}</Text>

        <View style={styles.sectionCard}>
          <HoloEdge of={styles.sectionCard} />
          <SettingsRow
            icon="mail-outline"
            label={t("edit.changeEmail")}
            onPress={() => router.push("/change-email")}
          />

          <SettingsRow
            icon="key-outline"
            label={t("edit.changePassword")}
            onPress={() => router.push("/change-password")}
          />

          <SettingsRow
            icon="person-outline"
            label={t("set.changeName")}
            hint={t("set.changeNameHint")}
            onPress={() => router.push("/request-name-change")}
            last
          />
        </View>

        <Text style={styles.blockLabel}>{t("set.block.help")}</Text>

        <View style={styles.sectionCard}>
          <HoloEdge of={styles.sectionCard} />
          <SettingsRow
            icon="chatbubble-ellipses-outline"
            label={t("restricted.writeAdmin")}
            onPress={() => router.push("/contact-admin")}
            last
          />
        </View>

        <Text style={styles.blockLabel}>{t("set.block.account")}</Text>

        <View style={styles.sectionCard}>
          <HoloEdge of={styles.sectionCard} />
          <SettingsRow
            icon="trash-outline"
            label={
              confirmDelete
                ? t("set.deleteConfirm")
                : t("set.delete")
            }
            hint={
              confirmDelete
                ? t("set.deleteHint")
                : undefined
            }
            danger
            onPress={handleDelete}
            last
          />
        </View>

        {confirmDelete && (
          <TouchableOpacity
            onPress={() => setConfirmDelete(false)}
            activeOpacity={0.8}
          >
            <Text style={styles.cancelLink}>{t("set.dontDelete")}</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.screen,
  },

  container: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    flexGrow: 1,
  },

  backLink: {
    alignSelf: "flex-start",
    marginBottom: 12,
  },

  backLinkText: {
    fontSize: 15,
    color: C.textFaint,
  },

  title: {
    fontFamily: "Philosopher_700Bold",
    fontSize: 34,
    color: C.title,
    textAlign: "center",
  },

  subtitle: {
    fontFamily: "Philosopher_400Regular",
    fontSize: 13.5,
    letterSpacing: 2.5,
    color: C.caption,
    textAlign: "center",
    marginTop: 8,
  },

  tekmet: {
    alignSelf: "center",
    marginTop: 14,
    marginBottom: 22,
  },

  blockLabel: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 1.6,
    color: C.caption,
    marginBottom: 10,
  },

  sectionCard: {
    backgroundColor: C.card,
    borderRadius: 18,
    borderWidth: 0.75,
    borderColor: C.line28,
    overflow: "hidden",
    marginBottom: 24,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 15,
    borderBottomWidth: 0.75,
    borderBottomColor: C.line18,
  },

  rowLast: {
    borderBottomWidth: 0,
  },

  rowIcon: {
    marginRight: 12,
  },

  rowTextWrap: {
    flex: 1,
  },

  rowLabel: {
    fontSize: 15,
    color: C.text,
  },

  rowLabelDanger: {
    color: C.dangerText,
  },

  rowHint: {
    marginTop: 3,
    fontSize: 12,
    lineHeight: 17,
    color: C.textHint,
  },

  cancelLink: {
    textAlign: "center",
    fontSize: 15,
    color: C.textFaint,
    textDecorationLine: "underline",
  },
});
