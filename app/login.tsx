import {
  Philosopher_400Regular,
  Philosopher_700Bold,
  useFonts,
} from "@expo-google-fonts/philosopher";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useRef, useState } from "react";
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Glass, Tekmet } from "../components/mingi";
import { useResumeSession } from "../lib/useResumeSession";
import { useSmartKeyboard } from "../lib/useSmartKeyboard";
import { translateAuthError } from "../services/errorService";
import { getCurrentProfile, signInUser } from "../services/sessionService";

import { t, useLanguage } from "../services/i18nService";
import PrimaryButton from "../components/PrimaryButton";
import { C, barStyle } from "../lib/theme";
const glassInputProps = {
  radius: 16,
  tintColor: C.field,
  borderColor: C.line45,
  borderWidth: 0.75,
} as const;

export default function LoginScreen() {
  const lang = useLanguage(); // перерисовка при смене языка
  useSmartKeyboard(); // Веха 69: «умная клавиатура» включена на этом экране
  const resuming = useResumeSession(); // вход уже есть — сразу внутрь
  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  // Пока идёт вход — кнопка не жмётся второй раз (25.12.2026).
  const [busy, setBusy] = useState(false);
  // Глазик: показать набранный пароль — сразу видно опечатку.
  const [showPass, setShowPass] = useState(false);

  // 26.12.2026, сайт: на iPhone верный пароль один раз не приняли, а со
  // второго нажатия — приняли. Точная причина не установлена; на случай,
  // если автозаполнение вписало текст в поля незаметно для страницы,
  // при входе берём то, что реально стоит в полях.
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const typed = (ref: typeof emailRef, fallback: string): string => {
    const value =
      Platform.OS === "web" ? (ref.current as any)?.value : undefined;
    return typeof value === "string" ? value : fallback;
  };

  const handleLogin = async () => {
    if (busy) return;
    const emailNow = typed(emailRef, email);
    const passwordNow = typed(passwordRef, password);
    if (emailNow !== email) setEmail(emailNow);
    if (passwordNow !== password) setPassword(passwordNow);
    if (!emailNow.trim() || !passwordNow.trim()) {
      setError(t("login.error.empty"));
      return;
    }

    setBusy(true);
    try {
      await signInUser(emailNow, passwordNow);
      const profile = await getCurrentProfile();

      if (!profile) {
        setError(t("login.error.noProfile"));
        return;
      }

      if (profile.is_deleted) {
        setError("");
        router.replace("/profile-deleted");
        return;
      }

      if (profile.is_blocked) {
        setError("");
        router.replace("/access-restricted");
        return;
      }

      if (profile.moderation_status === "approved") {
        setError("");
        router.replace("/splash");
        return;
      }

      if (
        profile.moderation_status === "pending" ||
        profile.moderation_status === "needs_revision"
      ) {
        setError("");
        router.replace("/pending-approval");
        return;
      }

      setError(t("login.error.restricted"));
    } catch (e) {
      setError(translateAuthError(e));
    } finally {
      setBusy(false);
    }
  };

  if (!fontsLoaded || resuming) {
    return <View style={styles.container} />;
  }

  return (
    <View style={styles.container}>
      <StatusBar style={barStyle} />

      {/* Веха 69 «Клавиатура-2»: вместо старой обёртки — прокрутка,
          которая сама следит за клавиатурой. Пока клавиатура открыта,
          блок входа стоит по центру СВОБОДНОГО места над ней, а поле
          ввода всегда видно целиком вместе с рамкой (запас bottomOffset).
          На маленьком экране блок можно прокрутить пальцем. */}
      <KeyboardAwareScrollView
        style={styles.keyboardWrap}
        contentContainerStyle={styles.scrollContent}
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <Text style={styles.title}>{t("login.title")}</Text>
          <Text style={styles.subtitle}>{t("common.brandCaps")}</Text>

          <Tekmet style={styles.tekmet} />

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <TextInput
              ref={emailRef}
              placeholder={t("login.email")}
              placeholderTextColor={C.placeholder}
              style={styles.input}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                setError("");
              }}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              autoComplete="email"
              textContentType="username"
            />
          </Glass>

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <View style={styles.passRow}>
              <TextInput
                ref={passwordRef}
                placeholder={t("login.password")}
                placeholderTextColor={C.placeholder}
                style={[styles.input, styles.passInput]}
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setError("");
                }}
                secureTextEntry={!showPass}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="current-password"
                textContentType="password"
                onSubmitEditing={handleLogin}
              />
              <TouchableOpacity
                onPress={() => setShowPass((v) => !v)}
                style={styles.eye}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel={t("login.showPassword")}
              >
                <Ionicons
                  name={showPass ? "eye-off-outline" : "eye-outline"}
                  size={21}
                  color={C.caption}
                />
              </TouchableOpacity>
            </View>
          </Glass>

          {/* «Забыли пароль?» (25.12.2026): код на почту → новый пароль. */}
          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: "/forgot-password",
                params: { email: email.trim() },
              })
            }
            style={styles.forgotWrap}
          >
            <Text style={styles.forgotLink}>{t("login.forgotLink")}</Text>
          </TouchableOpacity>

          {!!error && <Text style={styles.error}>{error}</Text>}

          <PrimaryButton
            onPress={handleLogin}
            ready={!!email.trim() && !!password.trim()}
            busy={busy}
            style={styles.primaryShadow}
          >
            {busy ? "…" : t("common.continue")}
          </PrimaryButton>

          <TouchableOpacity onPress={() => router.push("/invite")}>
            <Text style={styles.link}>{t("login.noAccountLink")}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.screen,
  },

  keyboardWrap: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
  },

  content: {
    paddingHorizontal: 28,
    paddingVertical: 24,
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
    marginBottom: 26,
  },

  inputWrap: {
    marginBottom: 12,
  },

  input: {
    height: 52,
    paddingHorizontal: 16,
    fontSize: 15.5,
    color: C.text,
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : {}),
  },

  passRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  passInput: {
    flex: 1,
  },

  eye: {
    paddingHorizontal: 14,
    height: 52,
    justifyContent: "center",
  },

  forgotWrap: {
    alignSelf: "flex-end",
    marginTop: -2,
    marginBottom: 12,
    paddingVertical: 4,
  },

  forgotLink: {
    color: C.textSoft,
    fontSize: 13.5,
    textDecorationLine: "underline",
  },

  error: {
    color: C.dangerText,
    marginBottom: 12,
    fontSize: 14,
    textAlign: "center",
  },

  primaryShadow: {
    marginTop: 8,
    borderRadius: 18,
    shadowColor: C.shadowAccent,
    shadowOpacity: 0.45,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },

  buttonInner: {
    paddingVertical: 16,
    alignItems: "center",
  },

  primaryButtonText: {
    color: C.onColor,
    fontSize: 16,
    fontWeight: "600",
  },

  link: {
    color: C.textSoft,
    textAlign: "center",
    fontSize: 14,
    marginTop: 20,
    textDecorationLine: "underline",
  },
});
