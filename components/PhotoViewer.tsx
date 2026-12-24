// Единый просмотр фото на весь экран (25.12.2026).
//
// Раньше было три разных окна: фото в чате (чёрный фон, увеличение),
// фото в постах (листание, без увеличения) и аватарки (зелёный фон,
// пустое место на сайте не закрывало). Теперь везде одно и то же:
//
//   • тёмный фон, крестик сверху справа;
//   • закрыть: нажать в любое место (когда фото не увеличено), крестик,
//     «Назад» на телефоне, Esc на компьютере, смахнуть вверх/вниз;
//   • ФОТО (чат, посты): два пальца или двойное нажатие — увеличить,
//     увеличенное двигается пальцем; несколько фото листаются вбок
//     (на компьютере — стрелки и клавиши ← →); кнопка «Скачать»;
//     на телефоне долгое нажатие — «Сохранить в галерею»;
//   • АВАТАРКА: только посмотреть — без увеличения и скачивания.
//
// Сохранение на телефоне — модуль expo-media-library. Его родной части
// нет в сборках до версии 6: там фото открывается в браузере, где его
// можно сохранить долгим нажатием (обновление по воздуху не падает).
// На сайте — обычная загрузка файла.

import { Ionicons } from "@expo/vector-icons";
import { requireOptionalNativeModule } from "expo";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  Linking,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { t } from "../services/i18nService";
import CachedImage from "./CachedImage";

export type ViewerPhoto = {
  // Адрес фото или картинка из приложения (require) — для аватарки
  // по умолчанию.
  uri?: string | null;
  source?: any;
  name?: string | null;
};

type Props = {
  photos: ViewerPhoto[] | null;
  startIndex?: number;
  onClose: () => void;
  mode?: "photo" | "avatar";
};

const MAX_SCALE = 5;
const DOUBLE_TAP_SCALE = 2.5;
const CLOSE_SWIPE = 120;

// ─────────────────────────────────────────────────────────────────────
// Сохранение / скачивание

function fileNameFor(photo: ViewerPhoto): string {
  const raw = (photo.name || "").trim();
  if (raw && /\.[a-z0-9]{2,5}$/i.test(raw)) return raw;
  const fromUrl = (photo.uri || "").split("?")[0].split("/").pop() || "";
  if (/\.[a-z0-9]{2,5}$/i.test(fromUrl)) return fromUrl;
  return `mingi-tau-${Date.now()}.jpg`;
}

// Итог: "saved" — в галерее / скачано; "browser" — открыли в браузере.
async function savePhoto(photo: ViewerPhoto): Promise<"saved" | "browser"> {
  const uri = photo.uri || "";
  if (!uri) throw new Error("no uri");
  const name = fileNameFor(photo);

  if (Platform.OS === "web") {
    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      return "saved";
    } catch {
      // Не дали скачать напрямую — откроем фото во вкладке.
      window.open(uri, "_blank");
      return "browser";
    }
  }

  // Телефон: модуля галереи нет в этой сборке — открываем в браузере.
  if (!requireOptionalNativeModule("ExpoMediaLibrary")) {
    await Linking.openURL(uri);
    return "browser";
  }

  const MediaLibrary = require("expo-media-library");
  const FileSystem = require("expo-file-system/legacy");

  // Только запись: на Android 13+ разрешение не нужно вовсе.
  const permission = await MediaLibrary.requestPermissionsAsync(true);
  if (!permission.granted) throw new Error("denied");

  const target = `${FileSystem.cacheDirectory}${Date.now()}-${name.replace(
    /[^A-Za-z0-9._-]/g,
    "_",
  )}`;
  const { uri: localUri } = await FileSystem.downloadAsync(uri, target);
  await MediaLibrary.saveToLibraryAsync(localUri);
  FileSystem.deleteAsync(localUri, { idempotent: true }).catch(() => {});
  return "saved";
}

// ─────────────────────────────────────────────────────────────────────
// Одна страница: фото с жестами (или аватарка — только посмотреть)

function ViewerPage({
  photo,
  width,
  boxHeight,
  fullHeight,
  zoomable,
  onClose,
  onZoomChange,
  onLongPress,
}: {
  photo: ViewerPhoto;
  width: number;
  boxHeight: number;
  fullHeight: number;
  zoomable: boolean;
  onClose: () => void;
  onZoomChange: (zoomed: boolean) => void;
  onLongPress: () => void;
}) {
  const [zoomed, setZoomed] = useState(false);
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const savedTx = useSharedValue(0);
  const savedTy = useSharedValue(0);

  const reportZoom = (value: boolean) => {
    setZoomed(value);
    onZoomChange(value);
  };

  const clampTo = (s: number) => {
    "worklet";
    const maxX = Math.max(0, (width * s - width) / 2);
    const maxY = Math.max(0, (boxHeight * s - boxHeight) / 2);
    const nx = Math.min(maxX, Math.max(-maxX, tx.value));
    const ny = Math.min(maxY, Math.max(-maxY, ty.value));
    tx.value = withTiming(nx);
    ty.value = withTiming(ny);
    savedTx.value = nx;
    savedTy.value = ny;
  };

  const resetZoom = () => {
    "worklet";
    scale.value = withTiming(1);
    savedScale.value = 1;
    tx.value = withTiming(0);
    ty.value = withTiming(0);
    savedTx.value = 0;
    savedTy.value = 0;
    runOnJS(reportZoom)(false);
  };

  const pinch = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = Math.min(
        MAX_SCALE,
        Math.max(0.8, savedScale.value * e.scale),
      );
    })
    .onEnd(() => {
      if (scale.value <= 1.02) {
        resetZoom();
      } else {
        savedScale.value = scale.value;
        clampTo(scale.value);
        runOnJS(reportZoom)(true);
      }
    });

  // Без увеличения — только вертикальный жест (смахнуть, чтобы закрыть),
  // чтобы листание вбок досталось списку фото.
  const pan = (
    zoomed
      ? Gesture.Pan().averageTouches(true)
      : Gesture.Pan().activeOffsetY([-12, 12]).failOffsetX([-12, 12])
  )
    .onUpdate((e) => {
      if (savedScale.value > 1) {
        tx.value = savedTx.value + e.translationX;
        ty.value = savedTy.value + e.translationY;
      } else {
        ty.value = e.translationY;
      }
    })
    .onEnd((e) => {
      if (savedScale.value > 1) {
        clampTo(savedScale.value);
        return;
      }
      if (Math.abs(e.translationY) > CLOSE_SWIPE) {
        runOnJS(onClose)();
      } else {
        ty.value = withTiming(0);
      }
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .maxDelay(250)
    .onEnd((e) => {
      if (savedScale.value > 1) {
        resetZoom();
        return;
      }
      const s = DOUBLE_TAP_SCALE;
      const maxX = (width * s - width) / 2;
      const maxY = (boxHeight * s - boxHeight) / 2;
      const cx = Math.min(maxX, Math.max(-maxX, (width / 2 - e.x) * (s - 1)));
      const cy = Math.min(
        maxY,
        Math.max(-maxY, (fullHeight / 2 - e.y) * (s - 1)),
      );
      scale.value = withTiming(s);
      savedScale.value = s;
      tx.value = withTiming(cx);
      ty.value = withTiming(cy);
      savedTx.value = cx;
      savedTy.value = cy;
      runOnJS(reportZoom)(true);
    });

  const singleTap = Gesture.Tap().onEnd(() => {
    if (savedScale.value <= 1) runOnJS(onClose)();
  });

  const longPress = Gesture.LongPress()
    .minDuration(450)
    .onStart(() => {
      runOnJS(onLongPress)();
    });

  // ВАЖНО: в набор кладём ТОЛЬКО нужные жесты. Выключенный жест в
  // «исключающей» группе никогда не завершается — и одиночное нажатие
  // ждало бы его вечно (окно не закрывалось бы по нажатию).
  const canSave = zoomable && Platform.OS !== "web";
  const taps = zoomable
    ? canSave
      ? Gesture.Exclusive(longPress, doubleTap, singleTap)
      : Gesture.Exclusive(doubleTap, singleTap)
    : singleTap;
  const gestures = zoomable
    ? Gesture.Simultaneous(pinch, pan, taps)
    : Gesture.Simultaneous(pan, taps);

  const imageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value },
      { translateY: ty.value },
      { scale: scale.value },
    ],
  }));

  const source = photo.uri ? { uri: photo.uri } : photo.source;

  return (
    <GestureDetector gesture={gestures}>
      <View style={[styles.page, { width, height: fullHeight }]}>
        <Animated.View style={[{ width, height: boxHeight }, imageStyle]}>
          <CachedImage
            source={source}
            style={
              zoomable
                ? { width, height: boxHeight }
                : [styles.avatarImage, { width: Math.min(width - 40, 520) }]
            }
            resizeMode="contain"
          />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

// ─────────────────────────────────────────────────────────────────────

export default function PhotoViewer({
  photos,
  startIndex = 0,
  onClose,
  mode = "photo",
}: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<ViewerPhoto>>(null);
  const [index, setIndex] = useState(startIndex);
  const indexRef = useRef(startIndex);
  const [zoomed, setZoomed] = useState(false);
  const [toast, setToast] = useState("");

  const visible = !!photos && photos.length > 0;
  const many = !!photos && photos.length > 1;
  const isPhoto = mode === "photo";
  const boxHeight = height - insets.top - insets.bottom - 80;

  // Открыли заново — с нужного фото.
  useEffect(() => {
    if (!visible) return;
    indexRef.current = startIndex;
    setIndex(startIndex);
    setZoomed(false);
    setToast("");
  }, [visible, startIndex]);

  const goTo = (next: number) => {
    if (!photos) return;
    const clamped = Math.max(0, Math.min(photos.length - 1, next));
    indexRef.current = clamped;
    setIndex(clamped);
    listRef.current?.scrollToOffset({
      offset: clamped * width,
      animated: true,
    });
  };

  // Клавиатура на компьютере: Esc, ← →.
  useEffect(() => {
    if (!visible || Platform.OS !== "web" || typeof document === "undefined")
      return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") goTo(indexRef.current + 1);
      else if (e.key === "ArrowLeft") goTo(indexRef.current - 1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  const showToast = (text: string) => {
    setToast(text);
    setTimeout(() => setToast(""), 2200);
  };

  const doSave = async () => {
    if (!photos) return;
    const photo = photos[indexRef.current];
    try {
      const result = await savePhoto(photo);
      if (result === "saved") {
        showToast(
          Platform.OS === "web"
            ? t("viewer.downloaded")
            : t("viewer.savedToGallery"),
        );
      }
    } catch (e) {
      const denied = e instanceof Error && e.message === "denied";
      showToast(denied ? t("viewer.noPermission") : t("viewer.saveFailed"));
    }
  };

  // Долгое нажатие на телефоне — короткое меню «Сохранить».
  const askSave = () => {
    Alert.alert(t("viewer.photo"), undefined, [
      { text: t("viewer.save"), onPress: doSave },
      { text: t("common.cancel"), style: "cancel" },
    ]);
  };

  if (!visible) return null;

  const renderPage = (photo: ViewerPhoto) => (
    <ViewerPage
      photo={photo}
      width={width}
      boxHeight={boxHeight}
      fullHeight={height}
      zoomable={isPhoto}
      onClose={onClose}
      onZoomChange={setZoomed}
      onLongPress={askSave}
    />
  );

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <GestureHandlerRootView style={styles.backdrop}>
        {many ? (
          <FlatList
            ref={listRef}
            data={photos!}
            horizontal
            pagingEnabled
            scrollEnabled={!zoomed}
            initialScrollIndex={startIndex}
            getItemLayout={(_, i) => ({
              length: width,
              offset: width * i,
              index: i,
            })}
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item, i) => `${i}-${item.uri || "local"}`}
            onMomentumScrollEnd={(e) => {
              const i = Math.round(e.nativeEvent.contentOffset.x / width);
              indexRef.current = i;
              setIndex(i);
            }}
            renderItem={({ item }) => renderPage(item)}
          />
        ) : (
          renderPage(photos![0])
        )}

        {/* Верхняя полоса: счётчик, «Скачать», крестик */}
        <View style={[styles.top, { paddingTop: insets.top + 10 }]}>
          <Text style={styles.counter}>
            {many ? `${index + 1} / ${photos!.length}` : ""}
          </Text>
          <View style={styles.topButtons}>
            {isPhoto && !!photos![index]?.uri && (
              <TouchableOpacity
                style={styles.roundButton}
                onPress={doSave}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                accessibilityLabel={t("viewer.save")}
              >
                <Ionicons name="download-outline" size={23} color="#FFFFFF" />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.roundButton}
              onPress={onClose}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessibilityLabel={t("common.close")}
            >
              <Ionicons name="close" size={26} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Стрелки по бокам — для мыши */}
        {many && Platform.OS === "web" && index > 0 && (
          <TouchableOpacity
            style={[styles.arrow, styles.arrowLeft]}
            onPress={() => goTo(index - 1)}
          >
            <Ionicons name="chevron-back" size={30} color="#FFFFFF" />
          </TouchableOpacity>
        )}
        {many && Platform.OS === "web" && index < photos!.length - 1 && (
          <TouchableOpacity
            style={[styles.arrow, styles.arrowRight]}
            onPress={() => goTo(index + 1)}
          >
            <Ionicons name="chevron-forward" size={30} color="#FFFFFF" />
          </TouchableOpacity>
        )}

        {!!toast && (
          <View
            pointerEvents="none"
            style={[styles.toast, { bottom: insets.bottom + 28 }]}
          >
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        )}
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.94)",
    justifyContent: "center",
  },

  page: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  avatarImage: {
    alignSelf: "center",
    height: "100%",
    borderRadius: 20,
  },

  top: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 10,
  },

  counter: {
    fontSize: 14,
    fontWeight: "600",
    color: "rgba(255,255,255,0.85)",
  },

  topButtons: {
    flexDirection: "row",
    gap: 12,
  },

  roundButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  arrow: {
    position: "absolute",
    top: "50%",
    marginTop: -22,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  arrowLeft: {
    left: 12,
  },

  arrowRight: {
    right: 12,
  },

  toast: {
    position: "absolute",
    alignSelf: "center",
    backgroundColor: "rgba(255,255,255,0.92)",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
  },

  toastText: {
    color: "#2F4A3C",
    fontSize: 14,
    fontWeight: "600",
  },
});
