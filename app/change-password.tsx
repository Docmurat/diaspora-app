import {
  Philosopher_400Regular,
  Philosopher_700Bold,
  useFonts,
} from "@expo-google-fonts/philosopher";
import { Ionicons } from "@expo/vector-icons";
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
import { Glass, Tekmet } from "../components/mingi";
import { supabase } from "../lib/supabase";
import { t, useLanguage } from "../services/i18nService";
import { useSmartKeyboard } from "../lib/useSmartKeyboard";

function getPasswordErrorMessage(message?: string) {
  if (!message) {
    return t("pass.error.change");
  }

  const normalized = message.toLowerCase();

  if (normalized.includes("same password")) {
    return t("pass.error.same");
  }

  if (normalized.includes("weak password")) {
    return t("pass.error.weak");
  }

  if (normalized.includes("password should be at least")) {
    return t("pass.error.short");
  }

  if (normalized.includes("reauthentication")) {
    return t("pass.error.reauth");
  }

  if (normalized.includes("nonce")) {
    return t("pass.error.nonce");
  }

  if (normalized.includes("current password")) {
    return t("pass.error.current");
  }

  return t("pass.error.change");
}

const glassInputProps = {
  radius: 16,
  tintColor: "rgba(255,255,255,0.95)",
  borderColor: "rgba(93,140,120,0.45)",
  borderWidth: 0.75,
} as const;

export default function ChangePasswordScreen() {
  const lang = useLanguage(); // перерисовка при смене языка
  useSmartKeyboard(); // Веха 69: «умная клавиатура» включена на этом экране
  const insets = useSafeAreaInsets(); // «Назад» на одном уровне со всеми экранами
  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  // Глазик (25.12.2026): показать все три пароля — видно опечатку.
  const [showPass, setShowPass] = useState(false);

  const formValid = !!newPassword.trim() && !!repeatPassword.trim();

  const handleChangePassword = async () => {
    if (!newPassword.trim()) {
      setError(t("pass.error.empty"));
      return;
    }

    if (newPassword.length < 6) {
      setError(t("pass.error.short6"));
      return;
    }

    if (newPassword !== repeatPassword) {
      setError(t("pass.error.mismatch"));
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSuccessMessage("");

      const payload: {
        password: string;
        current_password?: string;
      } = {
        password: newPassword,
      };

      if (currentPassword.trim()) {
        payload.current_password = currentPassword;
      }

      const { error: updateError } = await supabase.auth.updateUser(payload);

      if (updateError) {
        setError(getPasswordErrorMessage(updateError.message));
        return;
      }

      setSuccessMessage(t("pass.success"));
      setCurrentPassword("");
      setNewPassword("");
      setRepeatPassword("");
      // 25.12.2026: успех — показываем «Пароль изменён» полсекунды-секунду
      // и сами закрываем экран (раньше окно оставалось открытым).
      setTimeout(() => {
        if (router.canGoBack()) router.back();
        else router.replace("/(tabs)/profile");
      }, 1200);
    } catch (e: any) {
      console.log("Ошибка смены пароля:", e);
      setError(getPasswordErrorMessage(e?.message));
    } finally {
      setLoading(false);
    }
  };

  if (!fontsLoaded) {
    return <View style={styles.screen} />;
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />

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
          <Text style={styles.title}>{t("pass.title")}</Text>
          <Text style={styles.subtitle}>{t("common.brandCaps")}</Text>

          <Tekmet style={styles.tekmet} />

          <Text style={styles.description}>{t("pass.desc")}</Text>

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <View style={styles.passRow}>
              <TextInput
                placeholder={t("pass.current")}
                placeholderTextColor="#8FA79A"
                style={[styles.input, styles.passInput]}
                value={currentPassword}
                onChangeText={(text) => {
                  setCurrentPassword(text);
                  setError("");
                  setSuccessMessage("");
                }}
                secureTextEntry={!showPass}
                autoCapitalize="none"
                autoCorrect={false}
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
                  color="#719686"
                />
              </TouchableOpacity>
            </View>
          </Glass>

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <View style={styles.passRow}>
              <TextInput
                placeholder={t("pass.new")}
                placeholderTextColor="#8FA79A"
                style={[styles.input, styles.passInput]}
                value={newPassword}
                onChangeText={(text) => {
                  setNewPassword(text);
                  setError("");
                  setSuccessMessage("");
                }}
                secureTextEntry={!showPass}
                autoCapitalize="none"
                autoCorrect={false}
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
                  color="#719686"
                />
              </TouchableOpacity>
            </View>
          </Glass>

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <View style={styles.passRow}>
              <TextInput
                placeholder={t("pass.repeat")}
                placeholderTextColor="#8FA79A"
                style={[styles.input, styles.passInput]}
                value={repeatPassword}
                onChangeText={(text) => {
                  setRepeatPassword(text);
                  setError("");
                  setSuccessMessage("");
                }}
                secureTextEntry={!showPass}
                autoCapitalize="none"
                autoCorrect={false}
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
                  color="#719686"
                />
              </TouchableOpacity>
            </View>
          </Glass>

          {!!error && <Text style={styles.error}>{error}</Text>}
          {!!successMessage && (
            <Text style={styles.success}>{successMessage}</Text>
          )}

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleChangePassword}
            disabled={loading || !formValid || !!successMessage}
            style={[
              styles.primaryShadow,
              (loading || !formValid) && styles.disabled,
            ]}
          >
            <Glass
              radius={18}
              tintColor="rgba(105,183,141,0.92)"
              borderColor="rgba(255,255,255,0.85)"
            >
              <View style={styles.buttonInner}>
                <Text style={styles.primaryButtonText}>
                  {loading ? t("edit.saving") : t("edit.changePassword")}
                </Text>
              </View>
            </Glass>
          </TouchableOpacity>

        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  backLink: {
    position: "absolute",
    left: 20,
    zIndex: 10,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  backLinkText: {
    fontSize: 15,
    color: "#96AC9E",
  },

  screen: {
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
    fontSize: 34,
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
    marginBottom: 18,
  },

  description: {
    fontSize: 14.5,
    lineHeight: 22,
    color: "#7E988B",
    textAlign: "center",
    marginBottom: 20,
  },

  inputWrap: {
    marginBottom: 12,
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

  success: {
    color: "#3F6B5B",
    marginBottom: 12,
    fontSize: 14,
    lineHeight: 21,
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
    justifyContent: "center",
    minHeight: 52,
  },

  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },

  disabled: {
    opacity: 0.7,
  },
});
