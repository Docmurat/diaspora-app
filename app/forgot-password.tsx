// «Забыли пароль?» (25.12.2026).
//
// Шаг 1: почта → почтальон send-email-code (purpose "reset_password")
//        присылает код из 6 цифр. Если такой почты нет среди участников,
//        почтальон тоже отвечает «отправлено», но письма не шлёт — по
//        экрану нельзя узнать, зарегистрирован ли человек.
// Шаг 2: код + новый пароль (дважды) → почтальон проверяет код и ставит
//        новый пароль. Сразу входим с ним; дальше маршрут решает
//        стартовый экран (одобрен / на модерации / ограничен).
// Правила кода те же, что при регистрации: живёт 10 минут, 5 попыток,
// новое письмо — не чаще раза в минуту.

import {
  Philosopher_400Regular,
  Philosopher_700Bold,
  useFonts,
} from "@expo-google-fonts/philosopher";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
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
import { supabase } from "../lib/supabase";
import { t, useLanguage } from "../services/i18nService";
import { signInUser } from "../services/sessionService";

const glassInputProps = {
  radius: 16,
  tintColor: "rgba(255,255,255,0.95)",
  borderColor: "rgba(93,140,120,0.45)",
  borderWidth: 0.75,
} as const;

// Ответ почтальона: при ошибке он кладёт понятный текст в error.
async function callMailer(body: Record<string, unknown>): Promise<any> {
  const { data, error } = await supabase.functions.invoke("send-email-code", {
    body,
  });
  if (error) {
    // У ошибок функции понятный текст лежит внутри context (как в
    // регистрации).
    let message = t("register.error.server");
    try {
      const answer = await (error as any).context?.json?.();
      if (answer?.error) message = String(answer.error);
    } catch {}
    throw new Error(message);
  }
  if (data?.error) throw new Error(String(data.error));
  return data;
}

export default function ForgotPasswordScreen() {
  useLanguage(); // перерисовка при смене языка
  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });
  const params = useLocalSearchParams();

  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState(String(params.email || ""));
  const [code, setCode] = useState("");
  const [pass1, setPass1] = useState("");
  const [pass2, setPass2] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  const cleanEmail = email.trim().toLowerCase();

  const sendCode = async () => {
    if (busy) return;
    if (!cleanEmail) {
      setError(t("forgot.error.email"));
      return;
    }
    setBusy(true);
    setError("");
    setInfo("");
    try {
      await callMailer({
        action: "send",
        email: cleanEmail,
        purpose: "reset_password",
      });
      setStep(2);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("err.network"));
    } finally {
      setBusy(false);
    }
  };

  const saveNewPassword = async () => {
    if (busy) return;
    if (!code.trim()) {
      setError(t("forgot.error.code"));
      return;
    }
    if (!pass1) {
      setError(t("pass.error.empty"));
      return;
    }
    if (pass1.length < 6) {
      setError(t("pass.error.short6"));
      return;
    }
    if (pass1 !== pass2) {
      setError(t("pass.error.mismatch"));
      return;
    }

    setBusy(true);
    setError("");
    setInfo("");
    try {
      await callMailer({
        action: "reset_password",
        email: cleanEmail,
        code: code.trim(),
        newPassword: pass1,
        purpose: "reset_password",
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : t("err.network"));
      setBusy(false);
      return;
    }

    // Пароль сменён — сразу входим. Куда дальше, решает стартовый экран.
    setInfo(t("forgot.done"));
    try {
      await signInUser(cleanEmail, pass1);
      router.replace("/");
    } catch {
      setInfo("");
      setError(t("forgot.doneManual"));
      setTimeout(() => router.replace("/login"), 1500);
    } finally {
      setBusy(false);
    }
  };

  if (!fontsLoaded) {
    return <View style={styles.container} />;
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <KeyboardAwareScrollView
        style={styles.keyboardWrap}
        contentContainerStyle={styles.scrollContent}
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <Text style={styles.title}>{t("forgot.title")}</Text>
          <Text style={styles.subtitle}>{t("common.brandCaps")}</Text>

          <Tekmet style={styles.tekmet} />

          {step === 1 ? (
            <>
              <Text style={styles.hint}>{t("forgot.step1")}</Text>

              <Glass {...glassInputProps} style={styles.inputWrap}>
                <TextInput
                  placeholder={t("login.email")}
                  placeholderTextColor="#8FA79A"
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
                  onSubmitEditing={sendCode}
                />
              </Glass>
            </>
          ) : (
            <>
              <Text style={styles.hint}>{t("forgot.step2")}</Text>
              <Text style={styles.emailShown}>{cleanEmail}</Text>

              <Glass {...glassInputProps} style={styles.inputWrap}>
                <TextInput
                  placeholder={t("forgot.code")}
                  placeholderTextColor="#8FA79A"
                  style={styles.input}
                  value={code}
                  onChangeText={(text) => {
                    setCode(text.replace(/\D/g, "").slice(0, 6));
                    setError("");
                  }}
                  keyboardType="number-pad"
                  autoComplete="one-time-code"
                  textContentType="oneTimeCode"
                  maxLength={6}
                />
              </Glass>

              <Glass {...glassInputProps} style={styles.inputWrap}>
                <View style={styles.passRow}>
                <TextInput
                  placeholder={t("pass.new")}
                  placeholderTextColor="#8FA79A"
                  style={[styles.input, styles.passInput]}
                  value={pass1}
                  onChangeText={(text) => {
                    setPass1(text);
                    setError("");
                  }}
                  secureTextEntry={!showPass}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="new-password"
                  textContentType="newPassword"
                />
                {/* Глазик: показать оба пароля (как в регистрации). */}
                <TouchableOpacity
                  onPress={() => setShowPass((v) => !v)}
                  style={styles.eye}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityLabel={t("login.showPassword")}
                >
                  <Ionicons
                    name={showPass ? "eye-off-outline" : "eye-outline"}
                    size={21}
                    color="#719686"
                  />
                </TouchableOpacity>
                </View>
              </Glass>

              <Glass {...glassInputProps} style={styles.inputWrap}>
                <TextInput
                  placeholder={t("pass.repeat")}
                  placeholderTextColor="#8FA79A"
                  style={styles.input}
                  value={pass2}
                  onChangeText={(text) => {
                    setPass2(text);
                    setError("");
                  }}
                  secureTextEntry={!showPass}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="new-password"
                  textContentType="newPassword"
                  onSubmitEditing={saveNewPassword}
                />
              </Glass>
            </>
          )}

          {!!error && <Text style={styles.error}>{error}</Text>}
          {!!info && <Text style={styles.info}>{info}</Text>}

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={step === 1 ? sendCode : saveNewPassword}
            style={styles.primaryShadow}
          >
            <Glass
              radius={18}
              tintColor="rgba(105,183,141,0.92)"
              borderColor="rgba(255,255,255,0.85)"
            >
              <View style={styles.buttonInner}>
                <Text style={styles.primaryButtonText}>
                  {busy
                    ? "…"
                    : step === 1
                      ? t("forgot.sendCode")
                      : t("forgot.save")}
                </Text>
              </View>
            </Glass>
          </TouchableOpacity>

          {step === 2 && (
            <>
              <TouchableOpacity onPress={sendCode} disabled={busy}>
                <Text style={styles.link}>{t("forgot.resend")}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setStep(1);
                  setCode("");
                  setError("");
                }}
              >
                <Text style={styles.link}>{t("forgot.otherEmail")}</Text>
              </TouchableOpacity>
            </>
          )}

          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.link}>{t("common.back")}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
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
    fontSize: 30,
    color: "#3F6B5B",
    textAlign: "center",
  },

  subtitle: {
    fontFamily: "Philosopher_400Regular",
    fontSize: 13.5,
    letterSpacing: 2.5,
    color: "#719686",
    textAlign: "center",
    marginTop: 8,
  },

  tekmet: {
    alignSelf: "center",
    marginTop: 14,
    marginBottom: 22,
  },

  hint: {
    color: "#4E7364",
    fontSize: 14.5,
    lineHeight: 21,
    textAlign: "center",
    marginBottom: 16,
  },

  emailShown: {
    color: "#2F4A3C",
    fontSize: 15,
    fontWeight: "600",
    textAlign: "center",
    marginTop: -6,
    marginBottom: 16,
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
    alignSelf: "stretch",
    justifyContent: "center",
  },

  inputWrap: {
    marginBottom: 12,
  },

  input: {
    height: 52,
    paddingHorizontal: 16,
    fontSize: 15.5,
    color: "#2F4A3C",
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : {}),
  },

  error: {
    color: "#C05B4D",
    marginBottom: 12,
    fontSize: 14,
    textAlign: "center",
  },

  info: {
    color: "#3F6B5B",
    marginBottom: 12,
    fontSize: 14,
    textAlign: "center",
  },

  primaryShadow: {
    marginTop: 8,
    borderRadius: 18,
    shadowColor: "#69B78D",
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
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },

  link: {
    color: "#4E7364",
    textAlign: "center",
    fontSize: 14,
    marginTop: 18,
    textDecorationLine: "underline",
  },
});
