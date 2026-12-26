// Подсказка под полем «Чем я могу быть полезен сообществу?»: что писать и
// сколько ещё осталось (правило — lib/profileRules.ts).

import { StyleSheet, Text } from "react-native";

import { BIO_MIN, bioIsNoise, bioLeft } from "../lib/profileRules";
import { useLanguage } from "../services/i18nService";
import { C } from "../lib/theme";

export default function BioHint({ value }: { value: string }) {
  const en = useLanguage() === "en";
  const left = bioLeft(value);

  if (left === 0) {
    return (
      <Text style={[styles.hint, styles.done]}>
        {en ? "✓ Great, thank you" : "✓ Отлично, спасибо"}
      </Text>
    );
  }

  if (bioIsNoise(value)) {
    return (
      <Text style={styles.hint}>
        {en
          ? "Please write in ordinary words how you can help"
          : "Напишите обычными словами, чем вы можете помочь"}
      </Text>
    );
  }

  return (
    <Text style={styles.hint}>
      {value.trim()
        ? en
          ? `A little more, please — ${left} more characters`
          : `Напишите чуть подробнее. Осталось знаков: ${left}`
        : en
          ? `At least ${BIO_MIN} characters. For example: “I can advise on car repairs and recommend a good mechanic in Nalchik”`
          : `Не меньше ${BIO_MIN} знаков. Например: «Помогу советом по ремонту авто, подскажу хорошего мастера в Нальчике»`}
    </Text>
  );
}

const styles = StyleSheet.create({
  hint: {
    fontSize: 12.5,
    lineHeight: 18,
    color: C.textMuted,
    marginTop: -4,
    marginBottom: 14,
    paddingHorizontal: 6,
  },

  done: {
    color: C.accent,
    fontWeight: "600",
  },
});
