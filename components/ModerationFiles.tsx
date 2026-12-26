// Вложения обращений (Веха 83): выбор файлов перед отправкой
// (FilesPicker) и показ в переписке (FilesList) — фото квадратами с
// просмотром и «Скачать», документы строкой.

import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { openDocument } from "../lib/openDocument";
import { t, useLanguage } from "../services/i18nService";
import {
  MAX_FILES,
  ModerationFile,
  pickDocuments,
  PickedFile,
  pickImages,
  signModerationFile,
} from "../services/moderationFiles";
import CachedImage from "./CachedImage";
import PhotoViewer from "./PhotoViewer";
import { C } from "../lib/theme";

export function FilesPicker({
  files,
  onChange,
  disabled,
}: {
  files: PickedFile[];
  onChange: (files: PickedFile[]) => void;
  disabled?: boolean;
}) {
  useLanguage();
  const [failed, setFailed] = useState(false);
  const left = MAX_FILES - files.length;

  const add = async (pick: (limit: number) => Promise<PickedFile[]>) => {
    setFailed(false);
    try {
      const picked = await pick(left);
      if (picked.length > 0) onChange([...files, ...picked].slice(0, MAX_FILES));
    } catch {
      setFailed(true);
    }
  };

  return (
    <View style={styles.picker}>
      {files.length > 0 && (
        <View style={styles.grid}>
          {files.map((file) => (
            <View key={file.key} style={styles.picked}>
              {file.type === "image" ? (
                <Image source={{ uri: file.uri }} style={styles.photo} />
              ) : (
                <View style={[styles.photo, styles.pickedDoc]}>
                  <Ionicons
                    name="document-text-outline"
                    size={22}
                    color={C.title}
                  />
                  <Text style={styles.pickedName} numberOfLines={2}>
                    {file.name}
                  </Text>
                </View>
              )}
              <TouchableOpacity
                hitSlop={8}
                disabled={disabled}
                onPress={() =>
                  onChange(files.filter((item) => item.key !== file.key))
                }
                style={styles.remove}
              >
                <Ionicons name="close" size={14} color={C.onColor} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {left > 0 && (
        <View style={styles.buttons}>
          <TouchableOpacity
            style={styles.button}
            activeOpacity={0.75}
            disabled={disabled}
            onPress={() => add(pickImages)}
          >
            <Ionicons name="image-outline" size={17} color={C.title} />
            <Text style={styles.buttonText}>{t("chat.attach.photo")}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.button}
            activeOpacity={0.75}
            disabled={disabled}
            onPress={() => add(pickDocuments)}
          >
            <Ionicons name="attach-outline" size={18} color={C.title} />
            <Text style={styles.buttonText}>{t("chat.attach.doc")}</Text>
          </TouchableOpacity>
        </View>
      )}

      {files.length > 0 && (
        <Text style={styles.note}>{t("files.keepNoteAdmin")}</Text>
      )}

      {failed && <Text style={styles.error}>{t("chat.error.pickFile")}</Text>}
    </View>
  );
}

function formatSize(bytes?: number | null): string {
  if (!bytes) return "";
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} ${t("chat.unit.kb")}`
    : `${(bytes / 1024 / 1024).toFixed(1)} ${t("chat.unit.mb")}`;
}

export function FilesList({ files }: { files?: ModerationFile[] | null }) {
  useLanguage();
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [viewerAt, setViewerAt] = useState<number | null>(null);
  const all = Array.isArray(files) ? files : [];
  // Через 30 дней файл стирает ночной уборщик (Веха 84).
  const list = all.filter((file) => !file.purged);
  const purged = all.length - list.length;
  const photos = list.filter((file) => file.type === "image");
  const paths = photos.map((file) => file.path).join("|");

  useEffect(() => {
    let alive = true;
    if (!paths) return;
    Promise.all(
      paths.split("|").map(async (path) => [path, await signModerationFile(path)]),
    ).then((pairs) => {
      if (alive) {
        setUrls(Object.fromEntries(pairs.filter(([, url]) => !!url)) as any);
      }
    });
    return () => {
      alive = false;
    };
  }, [paths]);

  if (all.length === 0) return null;
  const ready = photos.filter((file) => urls[file.path]);

  return (
    <View style={styles.list}>
      {photos.length > 0 && (
        <View style={styles.grid}>
          {photos.map((file) => (
            <TouchableOpacity
              key={file.path}
              activeOpacity={0.85}
              disabled={!urls[file.path]}
              onPress={() => setViewerAt(ready.indexOf(file))}
            >
              {urls[file.path] ? (
                <CachedImage
                  source={{ uri: urls[file.path] }}
                  style={styles.photo}
                />
              ) : (
                <View style={styles.photo} />
              )}
            </TouchableOpacity>
          ))}
        </View>
      )}

      {list
        .filter((file) => file.type !== "image")
        .map((file) => (
          <TouchableOpacity
            key={file.path}
            style={styles.doc}
            activeOpacity={0.75}
            onPress={async () => 
              openDocument(await signModerationFile(file.path), file.name)
            }
          >
            <Ionicons name="document-text-outline" size={18} color={C.title} />
            <Text style={styles.docName} numberOfLines={1}>
              {file.name}
            </Text>
            <Text style={styles.docSize}>{formatSize(file.size)}</Text>
            <Ionicons name="download-outline" size={16} color={C.accent} />
          </TouchableOpacity>
        ))}

      {purged > 0 && (
        <Text style={styles.note}>{t("files.expired", { N: purged })}</Text>
      )}

      {viewerAt !== null && (
        <PhotoViewer
          photos={ready.map((file) => ({
            uri: urls[file.path],
            name: file.name,
          }))}
          startIndex={viewerAt}
          onClose={() => setViewerAt(null)}
        />
      )}
    </View>
  );
}

const pointer =
  Platform.OS === "web" ? ({ cursor: "pointer" } as any) : ({} as any);

const styles = StyleSheet.create({
  picker: { marginTop: 8, marginBottom: 12 },
  list: { marginTop: 8, gap: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },

  photo: {
    width: 84,
    height: 84,
    borderRadius: 12,
    backgroundColor: C.imageStub,
  },

  picked: { marginBottom: 4 },

  pickedDoc: {
    alignItems: "center",
    justifyContent: "center",
    padding: 6,
  },

  pickedName: {
    fontSize: 10.5,
    lineHeight: 13,
    color: C.textSoft,
    textAlign: "center",
    marginTop: 4,
  },

  remove: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.photoShade70,
    ...pointer,
  },

  buttons: { flexDirection: "row", gap: 8, marginTop: 6 },

  button: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    paddingHorizontal: 13,
    borderRadius: 12,
    backgroundColor: C.accentTint13,
    ...pointer,
  },

  buttonText: { fontSize: 13.5, fontWeight: "600", color: C.title },
  note: { fontSize: 12, lineHeight: 16, color: C.textMuted, marginTop: 8 },
  error: { fontSize: 12.5, color: C.dangerText, marginTop: 8 },

  doc: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 11,
    borderRadius: 12,
    backgroundColor: C.card,
    borderWidth: 0.75,
    borderColor: C.line28,
    ...pointer,
  },

  docName: { flex: 1, minWidth: 0, fontSize: 13.5, color: C.text },
  docSize: { fontSize: 11.5, color: C.textHint },
});
