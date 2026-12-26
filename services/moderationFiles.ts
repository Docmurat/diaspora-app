// Фото и документы в обращениях к администрации (Веха 83).
// Файлы — на закрытой полке «moderation-files», в папке отправителя;
// открываются по подписанной ссылке (1 час). В сообщении хранится только
// список {path, name, size, type}.

import * as DocumentPicker from "expo-document-picker";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

import { getSessionUser } from "../lib/authFast";
import { supabase } from "../lib/supabase";
import { readUploadBody } from "../lib/uploadBody";

const BUCKET = "moderation-files";
const MAX_BYTES = 15 * 1024 * 1024;
export const MAX_FILES = 10;

export type ModerationFile = {
  path: string;
  name: string;
  size: number | null;
  type: "image" | "file";
  purged?: boolean; // стёрт по сроку хранения (Веха 84)
};

export type PickedFile = {
  key: string;
  uri: string;
  name: string;
  type: "image" | "file";
  mimeType: string;
  webFile?: Blob | null;
};

const newKey = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${Math.random()
    .toString(36)
    .slice(2, 10)}`;

export async function pickImages(limit: number): Promise<PickedFile[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 1,
    allowsMultipleSelection: true,
    selectionLimit: limit,
  });
  if (result.canceled) return [];

  return Promise.all(
    result.assets.slice(0, limit).map(async (asset, i) => {
      const base = (asset.fileName || `photo-${i + 1}`).replace(/\.[^.]+$/, "");
      try {
        // Ужимаем до 1600 px, как фото в чате.
        const w = asset.width || 0;
        const h = asset.height || 0;
        const resize =
          Math.max(w, h) > 1600
            ? [{ resize: w >= h ? { width: 1600 } : { height: 1600 } }]
            : [];
        const small = await ImageManipulator.manipulateAsync(
          asset.uri,
          resize,
          { compress: 0.85, format: ImageManipulator.SaveFormat.JPEG },
        );
        return {
          key: newKey(),
          uri: small.uri,
          name: `${base}.jpg`,
          type: "image" as const,
          mimeType: "image/jpeg",
        };
      } catch {
        return {
          key: newKey(),
          uri: asset.uri,
          name: asset.fileName || `${base}.jpg`,
          type: "image" as const,
          mimeType: asset.mimeType || "image/jpeg",
        };
      }
    }),
  );
}

export async function pickDocuments(limit: number): Promise<PickedFile[]> {
  const result = await DocumentPicker.getDocumentAsync({
    copyToCacheDirectory: true,
    multiple: true,
  });
  if (result.canceled) return [];

  return result.assets.slice(0, limit).map((asset) => {
    const mimeType = asset.mimeType || "application/octet-stream";
    return {
      key: newKey(),
      uri: asset.uri,
      name: asset.name || "file",
      type: mimeType.startsWith("image/") ? ("image" as const) : ("file" as const),
      mimeType,
      webFile: (asset as any).file ?? null,
    };
  });
}

export async function uploadModerationFiles(
  files: PickedFile[],
): Promise<ModerationFile[] | null> {
  if (files.length === 0) return null;
  const {
    data: { user },
  } = await getSessionUser();
  if (!user?.id) throw new Error("Пользователь не авторизован");

  return Promise.all(
    files.map(async (file) => {
      const { body, size } = await readUploadBody(file.uri, file.webFile);
      if (size > MAX_BYTES) {
        throw new Error(`Файл «${file.name}» больше 15 МБ`);
      }
      // В пути — только латиница; понятное имя храним отдельно.
      const ext = file.name.match(/\.[A-Za-z0-9]{1,8}$/)?.[0].toLowerCase() || "";
      const path = `${user.id}/${newKey()}${ext}`;
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(path, body, { contentType: file.mimeType, upsert: false });
      if (error) throw new Error(error.message);
      return { path, name: file.name, size, type: file.type };
    }),
  );
}

// Подпись помним ~50 минут: та же ссылка — картинка не мигает.
const signed = new Map<string, { url: string; at: number }>();

export async function signModerationFile(path: string): Promise<string | null> {
  const known = signed.get(path);
  if (known && Date.now() - known.at < 50 * 60 * 1000) return known.url;
  try {
    const { data } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(path, 3600);
    if (!data?.signedUrl) return null;
    signed.set(path, { url: data.signedUrl, at: Date.now() });
    return data.signedUrl;
  } catch {
    return null;
  }
}

// Подпись к сообщению без текста (её видно в уведомлении).
export function filesCaption(files: PickedFile[]): string {
  const photos = files.filter((f) => f.type === "image").length;
  if (photos === files.length) return photos === 1 ? "📷 Фото" : `📷 Фото: ${photos}`;
  return files.length === 1 ? `📎 ${files[0].name}` : `📎 Файлы: ${files.length}`;
}
