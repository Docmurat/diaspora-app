// Просмотр одного фото на весь экран (чат). С 25.12.2026 — тонкая
// обёртка над общим окном PhotoViewer (одинаковое во всём приложении:
// увеличение, «Скачать», долгое нажатие — «Сохранить», закрытие нажатием).

import PhotoViewer from "./PhotoViewer";

type Props = {
  uri: string | null;
  onClose: () => void;
  name?: string | null;
};

export default function PhotoFullscreen({ uri, onClose, name }: Props) {
  return (
    <PhotoViewer
      photos={uri ? [{ uri, name }] : null}
      onClose={onClose}
      mode="photo"
    />
  );
}
