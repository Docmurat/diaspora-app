// «Истории» на весь экран при первом открытии Поиска и Стены (решение
// владельца 28.12: по образцу историй в больших магазинах; остальные
// вкладки понятны без объяснений). Полоски вверху, картинка, крупный
// текст. «Далее» или нажатие справа — вперёд, слева — назад, крестик —
// закрыть; «Назад» Android листает назад, с первой — закрывает. Сами
// НЕ перелистываются: каждый читает в своём темпе. Живёт в
// app/(tabs)/_layout.tsx поверх вкладок и панели. Картинки —
// GuideScene.tsx; что уже закрыто — lib/tabGuides.ts; тексты —
// services/translations.ts, ключи guide.*.
//
// Это обычный слой, а не системное окно (Modal): так он остаётся в колонке
// сайта и не спорит с экранами, открытыми поверх вкладок (пуш, чат).

import { Ionicons } from "@expo/vector-icons";
import { useFonts, Philosopher_700Bold } from "@expo-google-fonts/philosopher";
import { useIsFocused } from "@react-navigation/native";
import { useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  Animated,
  BackHandler,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import {
  closeTabGuide,
  getSeenTabGuides,
  subscribeTabGuides,
  type TabGuideKey,
} from "../lib/tabGuides";
import { C } from "../lib/theme";
import { t, useLanguage } from "../services/i18nService";
import GuideScene, {
  SCENE_HEIGHT,
  SCENE_WIDTH,
  type SceneName,
} from "./GuideScene";

// Истории по порядку; тексты — guide.<имя>.title / .text. Тон — разговор
// со своими, а не инструкция (решение владельца 28.12.2026).
const GUIDES: Record<TabGuideKey, SceneName[]> = {
  index: ["job", "work", "me"],
  help: ["ask", "category", "hidden", "done"],
};

export default function TabGuide() {
  useLanguage(); // перерисовка при смене языка
  const insets = useSafeAreaInsets();
  const segments = useSegments() as string[];
  const focused = useIsFocused(); // поверх вкладок ничего не открыто
  const [fontsLoaded] = useFonts({ Philosopher_700Bold });
  const seen = useSyncExternalStore(
    subscribeTabGuides,
    getSeenTabGuides,
    getSeenTabGuides,
  );

  const name = segments[0] === "(tabs)" ? segments[1] || "index" : "";
  const key = name in GUIDES ? (name as TabGuideKey) : null;
  const wanted =
    focused && fontsLoaded && key && seen && !seen.includes(key) ? key : null;

  // Сначала человек видит саму вкладку, через полсекунды — подсказку.
  const [shown, setShown] = useState<TabGuideKey | null>(null);
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const [page, setPage] = useState(0);
  const fade = useRef(new Animated.Value(0)).current;
  const turn = useRef(new Animated.Value(1)).current; // смена истории

  useEffect(() => {
    if (!wanted) {
      setShown(null);
      return;
    }
    const timer = setTimeout(() => {
      setPage(0);
      setShown(wanted);
    }, 500);
    return () => clearTimeout(timer);
  }, [wanted]);

  // Плавное появление окна и смена историй. ⚠️ Запускать ПОСЛЕ отрисовки
  // (здесь, в эффекте): начатая раньше анимация обрывается на нуле, и
  // окошко остаётся пустым.
  useEffect(() => {
    if (!shown) return;
    fade.setValue(0);
    const show = Animated.timing(fade, {
      toValue: 1,
      duration: 220,
      useNativeDriver: Platform.OS !== "web",
    });
    show.start();
    return () => show.stop();
  }, [shown, fade]);

  useEffect(() => {
    if (!shown) return;
    turn.setValue(0);
    const flip = Animated.timing(turn, {
      toValue: 1,
      duration: 260,
      useNativeDriver: Platform.OS !== "web",
    });
    flip.start();
    return () => flip.stop();
  }, [shown, page, turn]);

  useEffect(() => {
    if (!shown || Platform.OS !== "android") return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      if (page > 0) setPage(page - 1);
      else closeTabGuide(shown);
      return true;
    });
    return () => back.remove();
  }, [shown, page]);

  if (!shown || shown !== wanted) return null;
  const pages = GUIDES[shown];
  const scene = pages[page] || pages[0];
  const last = page >= pages.length - 1;
  const next = () => (last ? closeTabGuide(shown) : setPage(page + 1));
  const back = () => setPage(Math.max(0, page - 1));
  // Картинка вписывается в свободное место целиком.
  const scale = Math.min(
    1.25,
    room.width / SCENE_WIDTH,
    room.height / SCENE_HEIGHT,
  );

  return (
    <Animated.View
      style={[styles.overlay, { opacity: fade }]}
      accessibilityViewIsModal
    >
      <StatusBar style="light" />
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <LinearGradient id="storyBack" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={C.storyTop} />
            <Stop offset="0.62" stopColor={C.storyMid} />
            <Stop offset="1" stopColor={C.storyBottom} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#storyBack)" />
      </Svg>

      {/* Нажатие слева — назад, справа — вперёд (под кнопками) */}
      <View style={styles.zones}>
        <Pressable style={styles.zoneBack} onPress={back} accessible={false} />
        <Pressable style={styles.zoneNext} onPress={next} accessible={false} />
      </View>

      <View
        style={[
          styles.column,
          { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 18 },
        ]}
        pointerEvents="box-none"
      >
        <View style={styles.bars} pointerEvents="none">
          {pages.map((name, i) => (
            <View key={name} style={[styles.bar, i <= page && styles.barOn]} />
          ))}
        </View>

        <View style={styles.top} pointerEvents="box-none">
          <Text style={styles.section}>{t(`guide.${shown}.section`)}</Text>
          <TouchableOpacity
            onPress={() => closeTabGuide(shown)}
            style={styles.close}
            accessibilityRole="button"
            accessibilityLabel={t("guide.close")}
          >
            <Ionicons name="close" size={28} color={C.onColor} />
          </TouchableOpacity>
        </View>

        <Animated.View
          style={[styles.room, { opacity: turn }]}
          pointerEvents="none"
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            setRoom({ width, height });
          }}
        >
          {scale > 0 && (
            <View style={{ transform: [{ scale }] }}>
              <GuideScene name={scene} />
            </View>
          )}
        </Animated.View>

        <Animated.View
          style={[styles.words, { opacity: turn }]}
          pointerEvents="none"
        >
          <Text style={styles.title}>{t(`guide.${scene}.title`)}</Text>
          <Text style={styles.text}>{t(`guide.${scene}.text`)}</Text>
        </Animated.View>

        <TouchableOpacity
          onPress={next}
          activeOpacity={0.85}
          style={styles.button}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>
            {t(last ? "guide.ok" : "guide.next")}
          </Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
    alignItems: "center",
    backgroundColor: C.storyMid,
  },

  zones: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: "row",
  },
  zoneBack: { width: "32%" },
  zoneNext: { flex: 1 },

  column: {
    flex: 1,
    width: "100%",
    maxWidth: 480,
    paddingHorizontal: 20,
  },

  bars: { flexDirection: "row", gap: 5 },
  bar: {
    flex: 1,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: C.storyBar,
  },
  barOn: { backgroundColor: C.onColor },

  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 52,
  },
  section: {
    fontSize: 15,
    fontWeight: "600",
    color: C.storyText2,
  },
  close: {
    width: 48,
    height: 48,
    marginRight: -10,
    alignItems: "center",
    justifyContent: "center",
  },

  room: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  // Высота с запасом: картинка не прыгает от истории к истории.
  words: { minHeight: 196, paddingTop: 14 },
  title: {
    fontFamily: "Philosopher_700Bold",
    fontSize: 28,
    lineHeight: 34,
    color: C.onColor,
  },
  text: {
    fontSize: 16.5,
    lineHeight: 24,
    color: C.storyText2,
    marginTop: 8,
  },

  button: {
    height: 54,
    borderRadius: 18,
    marginTop: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.storyCard,
  },
  buttonText: { fontSize: 17, fontWeight: "700", color: C.storyTitle },
});
