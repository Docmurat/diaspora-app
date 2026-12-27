// КАК УСТАНОВИТЬ (28.12.2026) — две инструкции на экране «Инвайты»: для
// Android и для iPhone. Нажал — раскрылась, «Копировать» справа — текст
// в буфере. С инвайтом НЕ склеены (решение владельца): код отдельно, а
// инструкция — та, что подходит к телефону человека.
// ⚠️ Когда Google Play откроется для всех — добавить ссылку на него.
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { copyText } from "../lib/copyText";
import { C } from "../lib/theme";
import { t } from "../services/i18nService";
import { HoloEdge } from "./Shimmer";

const GUIDES = [
  { key: "android", icon: "logo-android", label: "Android" },
  { key: "iphone", icon: "logo-apple", label: "iPhone" },
] as const;

export default function InstallGuides() {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{t("inv.how.section")}</Text>

      {GUIDES.map(({ key, icon, label }) => {
        const isOpen = open === key;
        const text = t(`inv.how.${key}`);
        return (
          <View key={key} style={styles.card}>
            <HoloEdge of={styles.card} />
            <View style={styles.row}>
              <TouchableOpacity
                style={styles.name}
                activeOpacity={0.8}
                onPress={() => setOpen(isOpen ? null : key)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
              >
                <Ionicons name={icon} size={20} color={C.accent} />
                <Text style={styles.nameText}>{label}</Text>
                <Ionicons
                  name={isOpen ? "chevron-up" : "chevron-down"}
                  size={16}
                  color={C.caption}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.copy}
                activeOpacity={0.8}
                onPress={() => copyText(text)}
                accessibilityRole="button"
                accessibilityLabel={`${t("inv.copy")}: ${label}`}
              >
                <HoloEdge of={styles.copy} />
                <Ionicons name="copy-outline" size={15} color={C.title} />
                <Text style={styles.copyText}>{t("inv.copy")}</Text>
              </TouchableOpacity>
            </View>

            {isOpen && (
              <Text style={styles.text} selectable>
                {text}
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 16 },

  label: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 1.6,
    color: C.caption,
    marginBottom: 12,
  },

  card: {
    backgroundColor: C.card,
    borderRadius: 18,
    borderWidth: 0.75,
    borderColor: C.line28,
    marginBottom: 10,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingRight: 10,
  },

  name: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 54,
    paddingLeft: 16,
  },
  nameText: { fontSize: 15.5, fontWeight: "600", color: C.title },

  copy: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    paddingHorizontal: 13,
    borderRadius: 18,
    borderWidth: 0.75,
    borderColor: C.line45,
    backgroundColor: C.card,
  },
  copyText: { fontSize: 13, fontWeight: "600", color: C.title },

  text: {
    fontSize: 14.5,
    lineHeight: 21,
    color: C.text,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
});
