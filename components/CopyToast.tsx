// Плашка «Скопировано» (см. lib/copyText.ts). Стоит в корне приложения,
// нажатия пропускает сквозь себя, сама исчезает.

import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { onCopied } from "../lib/copyText";
import { t, useLanguage } from "../services/i18nService";

export default function CopyToast() {
  useLanguage(); // перерисовка при смене языка
  const insets = useSafeAreaInsets();
  const [shown, setShown] = useState<{ ok: boolean; at: number } | null>(null);

  useEffect(() => onCopied((ok) => setShown({ ok, at: Date.now() })), []);

  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setShown(null), 1600);
    return () => clearTimeout(timer);
  }, [shown]);

  if (!shown) return null;

  return (
    <View pointerEvents="none" style={[styles.wrap, { top: insets.top + 60 }]}>
      <View style={styles.pill}>
        <Ionicons
          name={shown.ok ? "copy-outline" : "alert-circle-outline"}
          size={14}
          color="#FFFFFF"
        />
        <Text style={styles.text}>
          {t(shown.ok ? "profile.copy.done" : "cab.copy.fail")}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 1001,
    elevation: 1001,
  },

  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: "rgba(63,107,91,0.94)",
  },

  text: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },
});
