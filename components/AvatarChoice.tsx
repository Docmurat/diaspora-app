// ДОБАВИТЬ ФОТО ПРОФИЛЯ (28.12.2026). Люди регистрировались без фото:
// «не видели, где добавлять» — серая гора в кружке выглядела логотипом.
// Теперь пустой кружок — это камера с «плюсом» и зелёная кнопка под ним.
// Стоит ТОЛЬКО на шаге 1 анкеты: повторять просьбу дальше владелец не
// захотел («навязчивым быть не стоит», 29.12). Фото НЕ обязательно.
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { C } from "../lib/theme";
import { t } from "../services/i18nService";
import AvatarCropModal, { prepareAvatarSource } from "./AvatarCrop";

export default function AvatarChoice({
  uri,
  onPicked,
  onError,
}: {
  uri: string; // пусто — фото ещё нет
  onPicked: (croppedUri: string) => void;
  onError: (message: string) => void;
}) {
  const [source, setSource] = useState<{
    uri: string;
    width: number;
    height: number;
  } | null>(null);

  // Разрешение не спрашиваем: системному окну выбора фото оно не нужно.
  const pick = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.9,
      });
      const asset = result.canceled ? null : result.assets?.[0];
      if (!asset) return;
      // Сразу уменьшаем, чтобы не держать в памяти тяжёлый оригинал
      setSource(
        await prepareAvatarSource(
          asset.uri,
          asset.width || 0,
          asset.height || 0,
        ),
      );
    } catch (e) {
      console.log("Фото профиля: не открылось:", e);
      onError(t("photo.error"));
    }
  };

  return (
    <View style={styles.wrap}>
      <TouchableOpacity
        onPress={pick}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={t(uri ? "photo.change" : "photo.add")}
      >
        {uri ? (
          <Image source={{ uri }} style={styles.image} />
        ) : (
          <View style={styles.empty}>
            <Ionicons name="camera-outline" size={42} color={C.accent} />
          </View>
        )}
        <View style={styles.badge}>
          <Ionicons
            name={uri ? "pencil" : "add"}
            size={uri ? 16 : 24}
            color={C.onColor}
          />
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={pick}
        activeOpacity={0.85}
        accessibilityRole="button"
        style={[styles.button, !!uri && styles.buttonQuiet]}
      >
        <Text style={[styles.buttonText, !!uri && styles.buttonTextQuiet]}>
          {t(uri ? "photo.change" : "photo.add")}
        </Text>
      </TouchableOpacity>

      {!uri && <Text style={styles.why}>{t("photo.why")}</Text>}

      {source && (
        <AvatarCropModal
          visible
          uri={source.uri}
          imageWidth={source.width}
          imageHeight={source.height}
          onCancel={() => setSource(null)}
          onDone={(croppedUri) => {
            setSource(null);
            onPicked(croppedUri);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", marginBottom: 22 },

  image: {
    width: 116,
    height: 116,
    borderRadius: 58,
    borderWidth: 2,
    borderColor: C.accent,
  },
  empty: {
    width: 116,
    height: 116,
    borderRadius: 58,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: C.accent,
    backgroundColor: C.chipSoft,
  },
  badge: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: C.screen,
    backgroundColor: C.accentFill,
  },

  button: {
    minWidth: 180,
    height: 46,
    paddingHorizontal: 24,
    borderRadius: 23,
    marginTop: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.accentFill,
  },
  buttonQuiet: { height: 36, marginTop: 6, backgroundColor: "transparent" },
  buttonText: { fontSize: 16, fontWeight: "700", color: C.onColor },
  buttonTextQuiet: { fontSize: 14.5, fontWeight: "600", color: C.title },

  why: {
    fontSize: 13.5,
    lineHeight: 19,
    color: C.caption,
    textAlign: "center",
    marginTop: 9,
    maxWidth: 280,
  },
});
