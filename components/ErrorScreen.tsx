// Спокойный экран на случай сбоя или неверной ссылки (29.12.2026): вместо
// английского текста движка. Без шрифтов, сети и навигации — он обязан
// открыться, даже когда сломалось что-то другое.
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { C } from "../lib/theme";

export default function ErrorScreen({
  title,
  text,
  button,
  onPress,
}: {
  title: string;
  text: string;
  button: string;
  onPress: () => void;
}) {
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.text}>{text}</Text>
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.85}
        accessibilityRole="button"
        style={styles.button}
      >
        <Text style={styles.buttonText}>{button}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    backgroundColor: C.screen,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: C.title,
    textAlign: "center",
  },
  text: {
    fontSize: 16,
    lineHeight: 23,
    color: C.text,
    textAlign: "center",
    marginTop: 12,
  },
  button: {
    marginTop: 26,
    minHeight: 52,
    paddingHorizontal: 28,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.accentFill,
  },
  buttonText: { fontSize: 16, fontWeight: "700", color: C.onColor },
});
