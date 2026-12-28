import {
  Philosopher_400Regular,
  Philosopher_700Bold,
  useFonts,
} from "@expo-google-fonts/philosopher";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { errorText } from "../services/errorService";
import { Glass, Tekmet } from "../components/mingi";
import { createComplaint } from "../services/complaintsService";

import { t, useLanguage } from "../services/i18nService";
import { useSmartKeyboard } from "../lib/useSmartKeyboard";
import PrimaryButton from "../components/PrimaryButton";
import GrowingInput from "../components/GrowingInput";
import { C, barStyle } from "../lib/theme";
const glassInputProps = {
  radius: 16,
  tintColor: C.field,
  borderColor: C.line45,
  borderWidth: 0.75,
} as const;

export default function ReportUserScreen() {
  const lang = useLanguage(); // перерисовка при смене языка
  useSmartKeyboard(); // Веха 69: «умная клавиатура» включена на этом экране
  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });

  const params = useLocalSearchParams();
  const targetUserId = String(params.userId || "");
  const targetUserName = String(params.userName || "");

  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async () => {
    if (!reason.trim()) {
      setError(t("report.error.empty"));
      return;
    }

    if (sending) return;

    try {
      setSending(true);
      setError("");

      await createComplaint({ targetUserId, reason });

      setSuccess(true);
    } catch (e) {
      const message = errorText(e, t("report.error.send"));
      setError(message);
    } finally {
      setSending(false);
    }
  };

  if (!fontsLoaded) {
    return <View style={styles.screen} />;
  }

  if (success) {
    return (
      <View style={styles.screen}>
        <StatusBar style={barStyle} />

        <View style={styles.center}>
          <Text style={styles.title}>{t("report.success.title")}</Text>
          <Text style={styles.subtitle}>{t("common.brandCaps")}</Text>

          <Tekmet style={styles.tekmet} />

          <Text style={styles.successText}>{t("report.success.text")}</Text>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.back()}
            style={styles.primaryShadow}
          >
            <Glass
              radius={18}
              tintColor={C.accentFill}
              borderColor={C.glassEdge}
            >
              <View style={styles.buttonInner}>
                <Text style={styles.primaryButtonText}>{t("report.return")}</Text>
              </View>
            </Glass>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style={barStyle} />

      {/* Веха 69 «Клавиатура-2»: прокрутка сама следит за клавиатурой —
          активное поле видно целиком с рамкой; клавиатура не прячется
          при прокрутке, тап по пустому месту — прячет. */}
      <KeyboardAwareScrollView
          style={styles.keyboardWrap}
          bottomOffset={24}
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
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

          <Text style={styles.title}>{t("report.title")}</Text>
          <Text style={styles.subtitle}>{t("common.brandCaps")}</Text>

          <Tekmet style={styles.tekmet} />

          {!!targetUserName && (
            <View style={styles.targetCard}>
              <Text style={styles.targetLabel}>{t("report.targetLabel")}</Text>
              <Text style={styles.targetName}>{targetUserName}</Text>
            </View>
          )}

          <Text style={styles.description}>{t("report.description")}</Text>

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <GrowingInput
              style={styles.textArea}
              value={reason}
              onChangeText={(text) => {
                setReason(text);
                setError("");
              }}
              placeholder={t("report.ph")}
              placeholderTextColor={C.placeholder}
              multiline
              textAlignVertical="top"
            />
          </Glass>

          {!!error && <Text style={styles.error}>{error}</Text>}

          <PrimaryButton
            onPress={handleSubmit}
            ready={!!reason.trim()}
            busy={sending}
            style={styles.primaryShadow}
          >
            {sending ? t("common.sending") : t("report.submit")}
          </PrimaryButton>

          <TouchableOpacity onPress={() => router.back()} activeOpacity={0.8}>
            <Text style={styles.cancelLink}>{t("common.cancel")}</Text>
          </TouchableOpacity>

          <Text style={styles.privacyNote}>{t("report.privacyNote")}</Text>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.screen,
  },

  keyboardWrap: {
    flex: 1,
  },

  container: {
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 40,
    flexGrow: 1,
  },

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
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
    marginBottom: 18,
  },

  targetCard: {
    backgroundColor: C.dangerTint06,
    borderRadius: 18,
    borderWidth: 0.75,
    borderColor: C.dangerLine35,
    padding: 16,
    marginBottom: 16,
  },

  targetLabel: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 1.4,
    color: C.dangerText,
    marginBottom: 6,
  },

  targetName: {
    fontFamily: "Philosopher_700Bold",
    fontSize: 19,
    color: C.title,
  },

  description: {
    fontSize: 14,
    lineHeight: 21,
    color: C.textMuted,
    marginBottom: 16,
  },

  inputWrap: {
    marginBottom: 14,
  },

  textArea: {
    minHeight: 150,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    fontSize: 15.5,
    lineHeight: 22,
    color: C.text,
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : {}),
  },

  error: {
    color: C.dangerText,
    marginBottom: 12,
    fontSize: 14,
    textAlign: "center",
  },

  primaryShadow: {
    borderRadius: 18,
    shadowColor: C.shadowAccent,
    shadowOpacity: 0.45,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },

  buttonInner: {
    paddingVertical: 15,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
  },

  primaryButtonText: {
    color: C.onColor,
    fontSize: 15.5,
    fontWeight: "600",
  },

  disabled: {
    opacity: 0.7,
  },

  cancelLink: {
    marginTop: 16,
    fontSize: 15,
    color: C.textFaint,
    textDecorationLine: "underline",
    textAlign: "center",
  },

  privacyNote: {
    marginTop: 24,
    fontSize: 12.5,
    lineHeight: 18,
    color: C.textHint,
    textAlign: "center",
  },

  successText: {
    fontSize: 14.5,
    lineHeight: 22,
    color: C.textMuted,
    textAlign: "center",
    marginBottom: 24,
    maxWidth: 340,
  },
});
