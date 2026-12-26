// Текст с живыми ссылками: адреса подчёркнуты и открываются нажатием.
// Что считать адресом — решает lib/links.ts (общее правило). Для анкет:
// «@имя» здесь тоже ссылка — на Телеграм.

import { Alert, Linking, StyleProp, StyleSheet, Text, TextStyle } from "react-native";

import { copyText } from "../lib/copyText";
import { splitLinks } from "../lib/links";
import { t } from "../services/i18nService";
import { C } from "../lib/theme";

type Props = {
  text?: string | null;
  style?: StyleProp<TextStyle>;
  linkStyle?: StyleProp<TextStyle>;
};

export async function openLink(url: string) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert(t("common.error"), t("profile.open.link"));
  }
}

export default function LinkedText({ text, style, linkStyle }: Props) {
  if (!text) return <Text style={style}>—</Text>;

  return (
    <Text style={style}>
      {splitLinks(text, true).map((part, i) =>
        part.url ? (
          <Text
            key={i}
            style={[styles.link, linkStyle]}
            onPress={() => openLink(part.url as string)}
            // Долгое нажатие на ссылку копирует только её.
            onLongPress={() => copyText(part.text)}
          >
            {part.text}
          </Text>
        ) : (
          part.text
        ),
      )}
    </Text>
  );
}

const styles = StyleSheet.create({
  link: {
    color: C.title,
    textDecorationLine: "underline",
  },
});
