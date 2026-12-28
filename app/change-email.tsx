import {
  Philosopher_400Regular,
  Philosopher_700Bold,
  useFonts,
} from "@expo-google-fonts/philosopher";
import { router } from "expo-router";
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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { errorText } from "../services/errorService";
import { Glass, Tekmet } from "../components/mingi";
import { supabase } from "../lib/supabase";
import { t, useLanguage } from "../services/i18nService";
import { useSmartKeyboard } from "../lib/useSmartKeyboard";
import PrimaryButton from "../components/PrimaryButton";
import { C, barStyle } from "../lib/theme";

const glassInputProps = {
  radius: 16,
  tintColor: C.field,
  borderColor: C.line45,
  borderWidth: 0.75,
} as const;

export default function ChangeEmailScreen() {
  const lang = useLanguage(); // перерисовка при смене языка
  useSmartKeyboard(); // Веха 69: «умная клавиатура» включена на этом экране
  const insets = useSafeAreaInsets(); // «Назад» на одном уровне со всеми экранами
  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });

  const [newEmail, setNewEmail] = useState("");
  const [code, setCode] = useState("");
  // Шаг 1 — ввод почты, шаг 2 — ввод кода из письма.
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // 22.12.2026: смена почты — нашим почтальоном send-email-code с кодом
  // (как при регистрации). Встроенная почта службы auth на ВМ не
  // настроена — прежний supabase.auth.updateUser({ email }) всегда падал
  // с «Не удалось отправить запрос на смену почты».
  const callMailer = async (body: Record<string, string>) => {
    const { data, error: fnError } = await supabase.functions.invoke(
      "send-email-code",
      { body: { ...body, purpose: "change_email" } },
    );
    if (fnError) {
      let message = t("mail.error.request");
      try {
        const context = await (fnError as any).context?.json?.();
        if (context?.error) message = context.error;
      } catch {}
      throw new Error(message);
    }
    return data;
  };

  const handleSendCode = async () => {
    const email = newEmail.trim().toLowerCase();

    if (!email) {
      setError(t("mail.error.empty"));
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError(t("mail.error.invalid"));
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSuccessMessage("");
      await callMailer({ action: "send", email });
      setCode("");
      setStep(2);
    } catch (e: any) {
      console.log("Ошибка отправки кода смены почты:", e);
      setError(errorText(e, t("mail.error.request")));
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    const email = newEmail.trim().toLowerCase();
    if (code.trim().length < 6) {
      setError(t("forgot.error.code"));
      return;
    }

    try {
      setLoading(true);
      setError("");
      await callMailer({ action: "change_email", email, code: code.trim() });
      // Подтянуть новую почту в сессию приложения.
      await supabase.auth.refreshSession().catch(() => {});
      setSuccessMessage(t("mail.success"));
    } catch (e: any) {
      console.log("Ошибка смены почты:", e);
      setError(errorText(e, t("mail.error.change")));
    } finally {
      setLoading(false);
    }
  };

  if (!fontsLoaded) {
    return <View style={styles.screen} />;
  }

  return (
    <View style={styles.screen}>
      <StatusBar style={barStyle} />

      {/* «Назад» сверху, на одном уровне со всеми экранами (Веха 65) */}
      {Platform.OS === "web" && (
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.8}
          style={[styles.backLink, { top: insets.top + 10 }]}
        >
          <Text style={styles.backLinkText}>{t("common.backArrow")}</Text>
        </TouchableOpacity>
      )}

      {/* Веха 69 «Клавиатура-2»: прокрутка сама следит за клавиатурой —
          блок стоит по центру свободного места над ней, рамки полей
          видны целиком, клавиатура не прячется при прокрутке, тап по
          пустому месту — прячет. */}
      <KeyboardAwareScrollView
        style={styles.keyboardWrap}
        contentContainerStyle={styles.scrollContent}
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <Text style={styles.title}>{t("mail.title")}</Text>
          <Text style={styles.subtitle}>{t("common.brandCaps")}</Text>

          <Tekmet style={styles.tekmet} />

          <Text style={styles.description}>{t("mail.desc")}</Text>

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <TextInput
              placeholder={t("mail.ph")}
              placeholderTextColor={C.placeholder}
              style={styles.input}
              value={newEmail}
              onChangeText={(text) => {
                setNewEmail(text);
                setError("");
                setSuccessMessage("");
              }}
              autoCapitalize="none"
              keyboardType="email-address"
              editable={step === 1 && !loading}
            />
          </Glass>

          {step === 2 && !successMessage && (
            <>
              <Text style={styles.description}>
                {t("mail.codeSent", { почта: newEmail.trim().toLowerCase() })}
              </Text>

              <Glass {...glassInputProps} style={styles.inputWrap}>
                <TextInput
                  placeholder={t("mail.codePh")}
                  placeholderTextColor={C.placeholder}
                  style={styles.input}
                  value={code}
                  onChangeText={(text) => {
                    setCode(text.replace(/\D/g, "").slice(0, 6));
                    setError("");
                  }}
                  keyboardType="number-pad"
                  maxLength={6}
                  editable={!loading}
                />
              </Glass>
            </>
          )}

          {!!error && <Text style={styles.error}>{error}</Text>}
          {!!successMessage && (
            <Text style={styles.success}>{successMessage}</Text>
          )}

          {!successMessage && (
            <PrimaryButton
              onPress={step === 1 ? handleSendCode : handleConfirm}
              ready={step === 1 ? !!newEmail.trim() : code.trim().length >= 6}
              busy={loading}
              style={styles.primaryShadow}
            >
              {loading ? t("common.sending") : step === 1 ? t("mail.getCode") : t("mail.confirm")}
            </PrimaryButton>
          )}

          {step === 2 && !successMessage && (
            <TouchableOpacity
              onPress={() => {
                setStep(1);
                setCode("");
                setError("");
              }}
              style={styles.secondaryLink}
            >
              <Text style={styles.secondaryLinkText}>{t("mail.otherEmail")}</Text>
            </TouchableOpacity>
          )}

        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  secondaryLink: {
    alignSelf: "center",
    marginTop: 16,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  secondaryLinkText: {
    fontSize: 14.5,
    color: C.caption,
    textDecorationLine: "underline",
  },

  backLink: {
    position: "absolute",
    left: 20,
    zIndex: 10,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  backLinkText: {
    fontSize: 15,
    color: C.textFaint,
  },

  screen: {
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
    marginBottom: 18,
  },

  description: {
    fontSize: 14.5,
    lineHeight: 22,
    color: C.textMuted,
    textAlign: "center",
    marginBottom: 20,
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

  error: {
    color: C.dangerText,
    marginBottom: 12,
    fontSize: 14,
    textAlign: "center",
  },

  success: {
    color: C.title,
    marginBottom: 12,
    fontSize: 14,
    lineHeight: 21,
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
    justifyContent: "center",
    minHeight: 52,
  },

  primaryButtonText: {
    color: C.onColor,
    fontSize: 16,
    fontWeight: "600",
  },

  disabled: {
    opacity: 0.7,
  },
});
