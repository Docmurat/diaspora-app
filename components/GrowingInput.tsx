// Большое поле ввода, которое растёт вместе с текстом (27.12.2026):
// новый пост, «Чем я могу быть полезен», сообщение администрации и т. п.
// Начальная высота — height или minHeight из стиля; растёт примерно до
// 15 строк, дальше текст прокручивается внутри.
// Поля чата и комментариев устроены отдельно (4 строки).

import { useRef } from "react";
import { StyleSheet, TextInput, TextInputProps } from "react-native";

import { useWebAutoGrow } from "../lib/useWebAutoGrow";

const MAX = 320;

export default function GrowingInput({ style, ...props }: TextInputProps) {
  const ref = useRef<TextInput>(null);
  const flat = StyleSheet.flatten(style) || {};
  const min = Number(flat.height ?? flat.minHeight ?? 110);
  useWebAutoGrow(ref, String(props.value ?? ""), min, MAX);

  return (
    <TextInput
      ref={ref}
      {...props}
      multiline
      style={[flat, { height: undefined, minHeight: min, maxHeight: MAX }]}
    />
  );
}
