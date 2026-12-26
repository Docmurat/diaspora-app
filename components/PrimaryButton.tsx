// Главная кнопка формы: «Далее», «Сохранить», «Отправить» (26.12.2026).
//
// По замечанию тестировщиков: раньше незаполненная форма отличалась лишь
// чуть более бледной кнопкой, а местами не отличалась вовсе. Теперь:
//   • серая   — ещё не всё заполнено. Нажать можно: экран объяснит, чего
//               не хватает (onPress сам проверяет поля и пишет ошибку);
//   • зелёная — всё готово;
//   • busy    — идёт отправка, повторное нажатие не проходит.

import type { ReactNode } from "react";
import {
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";

import { Glass } from "./mingi";
import { C } from "../lib/theme";

type Props = {
  children: ReactNode; // подпись
  onPress: () => void;
  ready?: boolean;
  busy?: boolean;
  style?: StyleProp<ViewStyle>; // отступы и тень экрана
};

export default function PrimaryButton({
  children,
  onPress,
  ready = true,
  busy = false,
  style,
}: Props) {
  const active = ready || busy;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      style={[style, !active && styles.flat, busy && styles.busy]}
    >
      <Glass
        radius={18}
        tintColor={active ? C.accentFill : C.disabledFill}
        borderColor={active ? C.glassEdge : C.disabledEdge}
      >
        <View style={styles.inner}>
          <Text style={[styles.text, !active && styles.textIdle]}>
            {children}
          </Text>
        </View>
      </Glass>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  inner: {
    minHeight: 52,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },

  text: {
    color: C.onColor,
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },

  textIdle: {
    color: C.textMuted,
  },

  // Серая кнопка — плоская, без тени.
  flat: {
    shadowOpacity: 0,
    elevation: 0,
  },

  busy: {
    opacity: 0.7,
  },
});
