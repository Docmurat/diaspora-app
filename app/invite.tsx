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
import { Glass, Tekmet } from "../components/mingi";
import { translateInviteError } from "../services/errorService";
import { validateInviteCode } from "../services/inviteService";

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

export default function InviteScreen() {
  const lang = useLanguage(); // перерисовка при смене языка
  useSmartKeyboard(); // Веха 69: «умная клавиатура» включена на этом экране
  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });

  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  const handleCheck = async () => {
    const normalized = code.trim().toUpperCase();

    if (!normalized) {
      setError(t("invite.error.empty"));
      return;
    }

    try {
      setChecking(true);
      setError("");

      await validateInviteCode(normalized);

      router.push({
        pathname: "/register",
        params: { inviteCode: normalized },
      });
    } catch (e) {
      console.log("invite check error:", e);
      setError(translateInviteError(e));
    } finally {
      setChecking(false);
    }
  };

  if (!fontsLoaded) {
    return <View style={styles.container} />;
  }

  return (
    <View style={styles.container}>
      <StatusBar style={barStyle} />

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
          <Text style={styles.title}>{t("invite.title")}</Text>
          <Text style={styles.subtitle}>{t("common.brandCaps")}</Text>

          <Tekmet style={styles.tekmet} />

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <TextInput
              placeholder={t("invite.codePlaceholder")}
              placeholderTextColor={C.placeholder}
              style={styles.input}
              value={code}
              onChangeText={(text) => {
                setCode(text);
                setError("");
              }}
              autoCapitalize="characters"
              autoCorrect={false}
              editable={!checking}
            />
          </Glass>

          {!!error && <Text style={styles.error}>{error}</Text>}

          <PrimaryButton
            onPress={handleCheck}
            ready={!!code.trim()}
            busy={checking}
            style={styles.primaryShadow}
          >
            {checking ? t("common.checking") : t("common.continue")}
          </PrimaryButton>

          <Text style={styles.hint}>{t("invite.noInvite")}</Text>

          <TouchableOpacity
            onPress={() => router.push("/request-invite")}
            activeOpacity={0.8}
          >
            <Text style={styles.link}>{t("invite.leaveRequest")}</Text>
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

  disabled: {
    opacity: 0.7,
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

  hint: {
    color: C.textMuted,
    textAlign: "center",
    fontSize: 14,
    marginTop: 20,
  },

  link: {
    color: C.textFaint,
    textAlign: "center",
    fontSize: 14,
    marginTop: 6,
    textDecorationLine: "underline",
  },
});
