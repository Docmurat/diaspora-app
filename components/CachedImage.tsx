// Картинка с запоминанием на телефоне (24.12.2026, ускорение).
//
// Обычная картинка React Native при каждом заходе на экран заново тянет
// фото из сети, а фото Стены и чатов вдобавок приходят по «подписанной»
// ссылке, которая меняется раз в час: для телефона это новая картинка.
// Здесь — expo-image (он уже был в приложении):
//   • фото запоминается в памяти и на диске телефона — при повторном
//     заходе появляется сразу, без загрузки;
//   • ключ запоминания для подписанной ссылки — путь к файлу БЕЗ
//     одноразовой подписи: новая подпись того же файла не качает его
//     заново;
//   • раскодирует фото под размер рамки — меньше памяти, глаже листается;
//   • появляется сразу. 26.12.2026: раньше любая картинка, даже уже
//     лежащая в телефоне, проявлялась 150 мс — при каждом заходе на экран
//     все аватарки разом «мигали».
//
// Подключение: заменить <Image source=… style=… resizeMode=…/> на
// <CachedImage …/> — те же поля.

import { Image as ExpoImage } from "expo-image";
import type { ImageSourcePropType, StyleProp, ImageStyle } from "react-native";

type Props = {
  source: ImageSourcePropType | { uri: string } | number | null | undefined;
  style?: StyleProp<ImageStyle>;
  resizeMode?: "cover" | "contain" | "stretch" | "center";
  // Свой ключ запоминания (например, путь файла в хранилище). С ним
  // картинка находится в памяти телефона даже без живой ссылки —
  // чат из памяти показывает фото сразу, без мигания (24.12.2026).
  cacheKey?: string;
  // Мягкое проявление, мс. По умолчанию 0 — показать сразу.
  transition?: number;
  onError?: () => void;
};

const FIT = {
  cover: "cover",
  contain: "contain",
  stretch: "fill",
  center: "none",
} as const;

// Подписанная ссылка хранилища: …/object/sign/<папка>/<путь>?token=…
// Ключ — всё до «?», то есть сам файл.
function keyFor(uri: string): string | undefined {
  if (uri.includes("/object/sign/")) return uri.split("?")[0];
  return undefined;
}

export default function CachedImage({
  source,
  style,
  resizeMode = "cover",
  cacheKey: ownKey,
  transition = 0,
  onError,
}: Props) {
  let src: any = source;
  if (source && typeof source === "object" && "uri" in (source as any)) {
    const uri = String((source as any).uri || "");
    const cacheKey = ownKey || keyFor(uri);
    src = cacheKey ? { uri, cacheKey } : { uri };
  }

  return (
    <ExpoImage
      source={src}
      style={style as any}
      contentFit={FIT[resizeMode]}
      cachePolicy="memory-disk"
      transition={transition}
      onError={onError}
    />
  );
}
