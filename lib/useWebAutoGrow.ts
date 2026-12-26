// САЙТ: поле ввода растёт вместе с текстом (26–27.12.2026). На телефоне
// это делает система, а браузер держит одну высоту: в чате это были две
// строки (скрепка и стрелка стояли ниже середины), в больших полях
// длинный текст прятался внутри.
//
// Чат и комментарии: от 1 до 4 строк, в поле добавить {...oneRow}.
// Большие поля форм — components/GrowingInput.tsx.

import { RefObject, useLayoutEffect } from "react";
import { Platform, TextInput } from "react-native";

export const oneRow: any = Platform.OS === "web" ? { rows: 1 } : {};

export function useWebAutoGrow(
  ref: RefObject<TextInput | null>,
  value: string,
  min = 44,
  max = 102, // четыре строки, дальше текст крутится внутри
) {
  useLayoutEffect(() => {
    if (Platform.OS !== "web") return;
    const field = ref.current as any;
    if (!field?.style) return;

    // Чтобы измерить текст, поле на миг сжимаем (само оно уменьшаться не
    // умеет). Страница при этом могла бы подпрыгнуть — возвращаем её.
    const scrolled: [any, number][] = [];
    for (let el = field.parentElement; el; el = el.parentElement) {
      if (el.scrollTop > 0) scrolled.push([el, el.scrollTop]);
    }
    const border = field.offsetHeight - field.clientHeight;
    field.style.height = `${min}px`;
    const wanted = field.scrollHeight + border;
    field.style.height = `${Math.min(max, Math.max(min, wanted))}px`;
    for (const [el, top] of scrolled) el.scrollTop = top;
  }, [ref, value, min, max]);
}
