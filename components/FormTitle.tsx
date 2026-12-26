// Подзаголовок группы полей в анкете: «ГОРОДА, ГДЕ МОЖНО МЕНЯ НАЙТИ»,
// «СФЕРА И ПРОФЕССИЯ».

import { StyleSheet, Text } from "react-native";

export default function FormTitle({ children }: { children: string }) {
  return <Text style={styles.title}>{children}</Text>;
}

const styles = StyleSheet.create({
  title: {
    fontSize: 10.5,
    fontWeight: "600",
    letterSpacing: 1.2,
    color: "#719686",
    marginTop: 8,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
});
