// САЙТ: поле ввода высотой в одну строку, растёт вместе с текстом
// (26.12.2026). На телефоне это делает система, а браузер всегда рисует
// поле в две строки — скрепка и стрелка оказывались ниже середины
// капсулы, а длинный текст не раздвигал поле.
//
// Вызвать с ref поля и его текстом; в само поле добавить {...oneRow}.

import { RefObject, useLayoutEffect } from "react";
import { Platform, TextInput } from "react-native";

const MIN = 44;
const MAX = 102; // четыре строки, дальше текст крутится внутри

export const oneRow: any = Platform.OS === "web" ? { rows: 1 } : {};

export function useWebAutoGrow(
  ref: RefObject<TextInput | null>,
  value: string,
) {
  useLayoutEffect(() => {
    if (Platform.OS !== "web") return;
    const field = ref.current as any;
    if (!field?.style) return;
    field.style.height = `${MIN}px`; // иначе поле не умеет уменьшаться
    field.style.height = `${Math.min(MAX, Math.max(MIN, field.scrollHeight))}px`;
  }, [ref, value]);
}
