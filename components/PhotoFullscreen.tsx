// Просмотр одного фото на весь экран внутри приложения (23.12.2026).
// Раньше фото из чата открывалось в браузере.
//
// Управление (24.12.2026 — по просьбе тестировщиков, фото не увеличивалось):
//   • два пальца — увеличить / уменьшить (до 5×);
//   • двойное нажатие — увеличить в 2,5 раза в этом месте / вернуть как было;
//   • увеличенное фото двигается одним пальцем;
//   • одно нажатие (когда фото не увеличено), крестик или смахивание
//     вверх/вниз — закрыть.
// На сайте — то же окно поверх страницы (двойной щелчок увеличивает).
//
// Жесты внутри Modal на Android работают только в своём
// GestureHandlerRootView — поэтому он здесь, внутри окна.

import { Ionicons } from "@expo/vector-icons";
import { useEffect } from "react";
import {
  Image,
  Modal,
  Platform,
  StyleSheet,
  TouchableOpacity,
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

type Props = {
  uri: string | null;
  onClose: () => void;
};

const MAX_SCALE = 5;
const DOUBLE_TAP_SCALE = 2.5;
const CLOSE_SWIPE = 120; // на сколько смахнуть, чтобы закрыть

export default function PhotoFullscreen({ uri, onClose }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const boxH = height - insets.top - insets.bottom - 80;

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const savedTx = useSharedValue(0);
  const savedTy = useSharedValue(0);

  // Новое фото — всегда без увеличения.
  useEffect(() => {
    scale.value = 1;
    savedScale.value = 1;
    tx.value = 0;
    ty.value = 0;
    savedTx.value = 0;
    savedTy.value = 0;
  }, [uri]);

  // Не даём увеличенному фото уехать за край.
  const clampTo = (s: number) => {
    "worklet";
    const maxX = Math.max(0, (width * s - width) / 2);
    const maxY = Math.max(0, (boxH * s - boxH) / 2);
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
  };

  const pinch = Gesture.Pinch()
    .onUpdate((e) => {
      const next = savedScale.value * e.scale;
      scale.value = Math.min(MAX_SCALE, Math.max(0.8, next));
    })
    .onEnd(() => {
      if (scale.value <= 1.02) {
        resetZoom();
      } else {
        savedScale.value = scale.value;
        clampTo(scale.value);
      }
    });

  const pan = Gesture.Pan()
    .averageTouches(true)
    .onUpdate((e) => {
      if (savedScale.value > 1) {
        tx.value = savedTx.value + e.translationX;
        ty.value = savedTy.value + e.translationY;
      } else {
        // Без увеличения — фото едет за пальцем вверх/вниз (смахнуть).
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
      // Увеличиваем то место, куда нажали.
      const s = DOUBLE_TAP_SCALE;
      const nx = (width / 2 - e.x) * (s - 1);
      const ny = (height / 2 - e.y) * (s - 1);
      const maxX = (width * s - width) / 2;
      const maxY = (boxH * s - boxH) / 2;
      const cx = Math.min(maxX, Math.max(-maxX, nx));
      const cy = Math.min(maxY, Math.max(-maxY, ny));
      scale.value = withTiming(s);
      savedScale.value = s;
      tx.value = withTiming(cx);
      ty.value = withTiming(cy);
      savedTx.value = cx;
      savedTy.value = cy;
    });

  const singleTap = Gesture.Tap().onEnd(() => {
    if (savedScale.value <= 1) runOnJS(onClose)();
  });

  const gestures = Gesture.Simultaneous(
    pinch,
    pan,
    Gesture.Exclusive(doubleTap, singleTap),
  );

  const imageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value },
      { translateY: ty.value },
      { scale: scale.value },
    ],
  }));

  return (
    <Modal
      visible={!!uri}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <GestureHandlerRootView style={styles.backdrop}>
        <GestureDetector gesture={gestures}>
          <Animated.View style={styles.fill}>
            {!!uri && (
              <Animated.View style={[{ width, height: boxH }, imageStyle]}>
                <Image
                  source={{ uri }}
                  style={{ width, height: boxH }}
                  resizeMode="contain"
                />
              </Animated.View>
            )}
          </Animated.View>
        </GestureDetector>

        <TouchableOpacity
          style={[styles.close, { top: insets.top + 10 }]}
          onPress={onClose}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Ionicons name="close" size={26} color="#FFFFFF" />
        </TouchableOpacity>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.94)",
  },

  fill: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  close: {
    position: "absolute",
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },
});
