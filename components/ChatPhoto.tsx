// Фото в переписке (25.12.2026) и миниатюры ленты Стены (26.12.2026):
// не мигает при открытии экрана.
//
// Чат сначала показывает переписку из памяти телефона, а через миг —
// свежую с сервера, где у того же фото уже другой адрес (живая ссылка).
// Раньше из-за этого картинка создавалась заново и проявлялась ещё раз.
// Теперь адрес, с которого фото показано, НЕ меняем, пока оно видно.
// На живую ссылку переходим, только если фото не нашлось в памяти.

import { useEffect, useState } from "react";
import type { ImageStyle, StyleProp } from "react-native";

import CachedImage from "./CachedImage";

type Props = {
  liveUri?: string | null; // живая ссылка с сервера (может ещё не прийти)
  memoryUri?: string | null; // адрес без подписи: только память телефона
  cacheKey?: string;
  style?: StyleProp<ImageStyle>;
};

export default function ChatPhoto({
  liveUri,
  memoryUri,
  cacheKey,
  style,
}: Props) {
  const [uri, setUri] = useState(liveUri || memoryUri || "");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (failed && liveUri && liveUri !== uri) {
      setUri(liveUri);
      setFailed(false);
    }
  }, [failed, liveUri, uri]);

  return (
    <CachedImage
      key={uri}
      source={{ uri }}
      cacheKey={cacheKey}
      style={style}
      resizeMode="cover"
      onError={() => setFailed(true)}
    />
  );
}
