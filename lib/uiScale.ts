// РАЗМЕР ИНТЕРФЕЙСА на Android (27.12.2026).
//
// Экран телефона меряется в условных единицах: у большого iPhone в ширину
// ~440, у многих Android — 360. Кнопки и текст у нас одного размера в
// единицах, поэтому на узком экране всё выглядело крупнее и теснее.
// Здесь размеры всех стилей уменьшаются СРАЗУ и В ОДНОМ МЕСТЕ: до 0,88
// на экране 360, постепенно до 1 на экране от 409 и шире.
//
// Как устроено: index.js подключает этот файл САМЫМ ПЕРВЫМ, он подменяет
// StyleSheet.create и размер значков. Поэтому:
//  • экраны писать как раньше, в обычных единицах;
//  • числа ВНЕ StyleSheet.create (style={{…}}) не меняются — если нужно,
//    чтобы такое число шло в ногу со стилями, писать ui(число);
//  • ширина экрана, отступы под вырез и клавиатура — настоящие, расчёты
//    (обрезка фото, лента чата) не затронуты.
//
// Настройки → «Размер»: «Обычный» (уменьшенный) или «Крупный» (как было).
// Выбор лежит в файле, потому что прочесть его надо мгновенно, до первого
// экрана; действует после перезапуска приложения.
// Сайт и iPhone не затронуты. Любая ошибка здесь = размеры как раньше.

import { Dimensions, Platform, StyleSheet } from "react-native";

const FULL_WIDTH = 409; // от этой ширины уменьшать не нужно
const MIN_SCALE = 0.88;

export type UiSize = "normal" | "large";

function sizeFile() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { File, Paths } = require("expo-file-system");
  return new File(Paths.document, "ui-size.txt");
}

function readSize(): UiSize {
  try {
    const file = sizeFile();
    return file.exists && file.textSync().trim() === "large"
      ? "large"
      : "normal";
  } catch {
    return "normal";
  }
}

function screenScale(): number {
  if (Platform.OS !== "android") return 1;
  try {
    const { width, height } = Dimensions.get("window");
    const side = Math.min(width, height);
    if (!side) return 1;
    return Math.min(1, Math.max(MIN_SCALE, side / FULL_WIDTH));
  } catch {
    return 1;
  }
}

const auto = screenScale();

// Есть ли из чего выбирать: на широком экране размеры и так полные.
export const canChooseSize = auto < 0.99;
export const currentSize: UiSize = canChooseSize ? readSize() : "normal";

const scale = currentSize === "large" ? 1 : auto;

// Число вне StyleSheet.create — в том же масштабе, что и стили.
export const ui = (value: number): number =>
  scale === 1 ? value : Math.round(value * scale * 100) / 100;

export function saveSize(size: UiSize): boolean {
  try {
    sizeFile().write(size);
    return true;
  } catch (e) {
    console.log("Размер интерфейса не сохранился:", e);
    return false;
  }
}

// Толщина рамок, прозрачность, flex и порядок слоёв не уменьшаются.
const SIZED =
  /^(width|height|minWidth|minHeight|maxWidth|maxHeight|flexBasis|top|bottom|left|right|start|end|gap|rowGap|columnGap|fontSize|lineHeight|letterSpacing|shadowRadius|(margin|padding)\w*|border\w*Radius)$/;

function scaleStyle(style: any): any {
  if (!style || typeof style !== "object" || Array.isArray(style)) return style;
  const out: any = {};
  for (const key of Object.keys(style)) {
    const value = style[key];
    if (typeof value === "number" && SIZED.test(key)) out[key] = ui(value);
    else if (key === "shadowOffset" && value) out[key] = scaleStyle(value);
    else out[key] = value;
  }
  return out;
}

function shrinkIcons() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const icons = require("@expo/vector-icons");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { cloneElement } = require("react");
  for (const Icon of [
    icons.Ionicons,
    icons.Feather,
    icons.MaterialCommunityIcons,
  ]) {
    const render = Icon?.prototype?.render;
    if (typeof render !== "function") continue;
    Icon.prototype.render = function () {
      const element = render.call(this);
      const size = element?.props?.size;
      return typeof size === "number"
        ? cloneElement(element, { size: ui(size) })
        : element;
    };
  }
}

if (scale !== 1) {
  try {
    const create = StyleSheet.create;
    (StyleSheet as any).create = (styles: any) => {
      const out: any = {};
      for (const name of Object.keys(styles)) {
        out[name] = scaleStyle(styles[name]);
      }
      return create(out);
    };
    shrinkIcons();
  } catch (e) {
    console.log("Размер интерфейса: оставлен как был", e);
  }
}
