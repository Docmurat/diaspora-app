import {
  Philosopher_400Regular,
  Philosopher_700Bold,
  useFonts,
} from "@expo-google-fonts/philosopher";
import { router } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { StatusBar } from "expo-status-bar";
import { Glass, Tekmet } from "../components/mingi";
import {
  createInviteRequest,
  InviteRequestUserError,
} from "../services/inviteRequestService";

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

export default function RequestInviteScreen() {
  const lang = useLanguage(); // перерисовка при смене языка
  useSmartKeyboard(); // Веха 69: «умная клавиатура» включена на этом экране
  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });

  const [fullName, setFullName] = useState("");
  const [contact, setContact] = useState("");
  const [about, setAbout] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (submitting) return;

    try {
      setSubmitting(true);
      setError("");

      await createInviteRequest({
        fullName,
        contact,
        about,
      });

      Alert.alert(t("request.success.title"), t("request.success.text"));

      router.back();
    } catch (e) {
      // Свои понятные тексты показываем как есть, технические ошибки
      // (сеть, база, движок) — общей переведённой фразой.
      if (e instanceof InviteRequestUserError) {
        setError(e.message);
      } else {
        console.warn("createInviteRequest failed", e);
        setError(t("request.error.send"));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!fontsLoaded) {
    return <View style={styles.emptyBg} />;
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
          <Text style={styles.title}>{t("request.title")}</Text>
          <Text style={styles.subtitle}>{t("common.brandCaps")}</Text>

          <Tekmet style={styles.tekmet} />

          <Text style={styles.description}>{t("request.description")}</Text>

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <TextInput
              placeholder={t("request.name")}
              placeholderTextColor={C.placeholder}
              style={styles.input}
              value={fullName}
              onChangeText={(text) => {
                setFullName(text);
                setError("");
              }}
            />
          </Glass>

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <TextInput
              placeholder={t("request.contact")}
              placeholderTextColor={C.placeholder}
              style={styles.input}
              value={contact}
              onChangeText={(text) => {
                setContact(text);
                setError("");
              }}
              autoCapitalize="none"
            />
          </Glass>

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <GrowingInput
              placeholder={t("request.about")}
              placeholderTextColor={C.placeholder}
              style={[styles.input, styles.textArea]}
              value={about}
              onChangeText={(text) => {
                setAbout(text);
                setError("");
              }}
              multiline
            />
          </Glass>

          {!!error && <Text style={styles.error}>{error}</Text>}

          <PrimaryButton
            onPress={handleSubmit}
            ready={!!fullName.trim() && !!contact.trim()}
            busy={submitting}
            style={styles.primaryShadow}
          >
            {submitting ? t("common.sending") : t("request.submit")}
          </PrimaryButton>

          {Platform.OS === "web" && (
            <TouchableOpacity
              onPress={() => router.back()}
              activeOpacity={0.8}
            >
              <Text style={styles.link}>{t("common.back")}</Text>
            </TouchableOpacity>
          )}
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  emptyBg: {
    flex: 1,
    backgroundColor: C.screen,
  },

  screen: {
    flex: 1,
    backgroundColor: C.screen,
  },

  keyboardWrap: {
    flex: 1,
  },

  container: {
    paddingHorizontal: 28,
    paddingTop: 80,
    paddingBottom: 40,
    flexGrow: 1,
    justifyContent: "center",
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
    fontSize: 14,
    lineHeight: 21,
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

  textArea: {
    height: 110,
    paddingTop: 14,
    textAlignVertical: "top",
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
    justifyContent: "center",
    minHeight: 52,
  },

  primaryButtonText: {
    color: C.onColor,
    fontSize: 16,
    fontWeight: "600",
  },

  link: {
    color: C.textFaint,
    textAlign: "center",
    fontSize: 14,
    marginTop: 20,
    textDecorationLine: "underline",
  },

  disabled: {
    opacity: 0.7,
  },
});
