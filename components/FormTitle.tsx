// Подзаголовок группы полей в анкете: «ГОРОДА, ГДЕ МОЖНО МЕНЯ НАЙТИ»,
// «СФЕРА И ПРОФЕССИЯ».

import { StyleSheet, Text } from "react-native";
import { C } from "../lib/theme";

export default function FormTitle({ children }: { children: string }) {
  return <Text style={styles.title}>{children}</Text>;
}

const styles = StyleSheet.create({
  title: {
    fontSize: 10.5,
    fontWeight: "600",
    letterSpacing: 1.2,
    color: C.caption,
    marginTop: 8,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
});
