// Содержимое файла для загрузки в хранилище Supabase.
//
// 23.12.2026: в приложении (Android, Hermes) загрузка через
// fetch(локальный адрес).blob() → storage.upload(blob) падала с
// «Network request failed» — вложения в чат и на стену помощи не
// прикреплялись совсем (на сайте работало: в браузере Blob настоящий).
// В приложении читаем файл в base64 и отдаём ArrayBuffer — так уже
// годами работают аватары, Ресурсы и Афиша.

import { decode } from "base64-arraybuffer";
import * as FileSystem from "expo-file-system/legacy";
import { Platform } from "react-native";

export type UploadBody = {
  body: Blob | ArrayBuffer;
  size: number;
};

export async function readUploadBody(
  uri: string,
  webFile?: Blob | null,
): Promise<UploadBody> {
  if (webFile) {
    return { body: webFile, size: webFile.size };
  }

  if (Platform.OS === "web") {
    const blob = await (await fetch(uri)).blob();
    return { body: blob, size: blob.size };
  }

  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: "base64" as any,
  });
  const buffer = decode(base64);
  return { body: buffer, size: buffer.byteLength };
}
