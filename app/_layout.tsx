import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { Stack, type ErrorBoundaryProps } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { KeyboardProvider } from "react-native-keyboard-controller";
import "react-native-reanimated";

import AccountGuard from "../components/AccountGuard";
import CopyToast from "../components/CopyToast";
import ErrorScreen from "../components/ErrorScreen";
import OfflineBanner from "../components/OfflineBanner";
import PushBridge from "../components/PushBridge";
import { C, barStyle, isDark } from "../lib/theme";
import { t } from "../services/i18nService";
import { paintWindowOnStart } from "../lib/windowColor";
import { HoloSensor, patchIcons } from "../components/Shimmer";

paintWindowOnStart();
patchIcons(); // голограмма (lib/shimmer.ts); выключена — ничего не делает

// Подложка экранов у навигации: в тёмной теме — наш тёмный фон.
const navTheme = isDark
  ? {
      ...DarkTheme,
      colors: { ...DarkTheme.colors, background: C.screen, card: C.screen },
    }
  : DefaultTheme;

// Иммунитет к системному увеличению шрифта («режим для слабовидящих»):
// вёрстка остаётся как нарисована (решение владельца, Веха 66).
// ⚠️ ВАЖНО (Веха 68): приём ниже (defaultProps) УМЕР в React 19 —
// телефон его игнорирует, вёрстка плыла (поймано на APK v2).
// НАСТОЯЩИЙ замок теперь на уровне коробки: plugins/withFixedFontScale.js
// (подключён в app.json) фиксирует масштаб шрифта в Android-активности.
// Строки ниже оставлены как безвредная страховка на старых путях.
// @ts-ignore — defaultProps для Text официально поддерживается в React Native
Text.defaultProps = { ...(Text as any).defaultProps, allowFontScaling: false };
// @ts-ignore
TextInput.defaultProps = {
  ...(TextInput as any).defaultProps,
  allowFontScaling: false,
};

// Сбой на любом экране: понятный текст вместо технического (29.12.2026).
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  console.log("Сбой экрана:", error);
  return (
    <ErrorScreen
      title={t("err.crash.title")}
      text={t("err.crash.text")}
      button={t("err.crash.retry")}
      onPress={retry}
    />
  );
}

export const unstable_settings = {
  initialRouteName: "index",
};

function AppFrame({ children }: { children: React.ReactNode }) {
  // На телефонах и планшетах — как есть. В браузере на широком экране —
  // колонка шириной с планшет по центру (десктопная вёрстка — в будущем).
  if (Platform.OS !== "web") {
    return <>{children}</>;
  }
  return (
    <View style={styles.webOuter}>
      <View style={styles.webFrame}>{children}</View>
    </View>
  );
}

export default function RootLayout() {
  // KeyboardProvider — библиотека «умной клавиатуры» (Веха 69 «Клавиатура-2»).
  // ВКЛЮЧЕНА ДЛЯ ВСЕГО ПРИЛОЖЕНИЯ (финал вехи): все экраны ввода переделаны
  // (KeyboardAwareScrollView / KeyboardAvoidingView из библиотеки), режим
  // окна в app.json — "resize" (старый "pan" убран). Вызовы
  // useSmartKeyboard() в экранах остались, но помощник теперь пустой.
  return (
    <KeyboardProvider>
      <ThemeProvider value={navTheme}>
        <AccountGuard />
        <HoloSensor />
        <PushBridge />
        <AppFrame>
          {/* animation: "none" — переходы между экранами без анимации
            (в родном приложении по умолчанию включалась системная). */}
          <Stack screenOptions={{ headerShown: false, animation: "none" }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="welcome" />
            <Stack.Screen name="login" />
            <Stack.Screen name="forgot-password" />
            <Stack.Screen name="register" />
            <Stack.Screen name="splash" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="chat" />
            <Stack.Screen name="help-post" />
            <Stack.Screen name="help-archive" />
            <Stack.Screen name="my-help-posts" />
            <Stack.Screen name="about-project" />
            <Stack.Screen name="new-help-post" />
            <Stack.Screen name="notifications" />
            <Stack.Screen name="settings" />
            <Stack.Screen name="user-profile" />
            <Stack.Screen name="edit-profile" />
            <Stack.Screen name="change-email" />
            <Stack.Screen name="change-password" />
            <Stack.Screen name="request-name-change" />
            <Stack.Screen name="invite" />
            <Stack.Screen name="invites" />
            <Stack.Screen name="request-invite" />
            <Stack.Screen name="pending-approval" />
            <Stack.Screen name="access-restricted" />
            <Stack.Screen name="profile-deleted" />
            <Stack.Screen name="contact-admin" />
            <Stack.Screen name="report-user" />
            <Stack.Screen name="suggest-resource" />
            <Stack.Screen name="resource-edit" />
            {/* Веха 74: Афиша */}
            <Stack.Screen name="suggest-event" />
            <Stack.Screen name="event-edit" />
            <Stack.Screen name="moderation" />
            <Stack.Screen name="moderation-case-details" />
            <Stack.Screen name="moderation-edit-profile" />
            <Stack.Screen name="consent" />
            <Stack.Screen name="memorandum" />
            <Stack.Screen name="terms" />
            <Stack.Screen name="privacy" />
            {/* Веха 73: публичная страница удаления аккаунта (для Google Play) */}
            <Stack.Screen name="delete-account" />
            {/* Веха 73: публичная страница стандартов безопасности детей (Google Play) */}
            <Stack.Screen name="child-safety" />
          </Stack>
        </AppFrame>
        {/* Веха 70: плашка «Нет соединения» поверх всех экранов */}
        <OfflineBanner />
        <CopyToast />
        <StatusBar style={barStyle} />
      </ThemeProvider>
    </KeyboardProvider>
  );
}

const styles = StyleSheet.create({
  webOuter: {
    flex: 1,
    alignItems: "center",
    backgroundColor: C.pageOutside,
  },
  webFrame: {
    flex: 1,
    width: "100%",
    maxWidth: 768,
    backgroundColor: C.screen,
    ...(Platform.OS === "web"
      ? { boxShadow: C.boxShadowFrame }
      : {}),
  },
});
