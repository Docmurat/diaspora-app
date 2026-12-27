// Картинки к «историям» Поиска и Стены (28.12.2026) — см. TabGuide.tsx.
//
// Приём: экран телефона приглушён, а нужная его часть вынесена вперёд
// крупной наклонённой карточкой, на неё показывает рука. Всё рисуется
// кодом (не файлы), поэтому подписи переводятся вместе с приложением.
// Цвета — C.story*: одинаковые во всех темах. Лица — из витрины
// демо-режима (сгенерированы, это не настоящие люди).

import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, type ReactNode } from "react";
import { Animated, Image, Platform, StyleSheet, Text, View } from "react-native";
import Svg, {
  Defs,
  LinearGradient,
  Rect,
  Stop,
} from "react-native-svg";

import { DEMO_AVATARS } from "../lib/demoAvatars";
import { C } from "../lib/theme";
import { ui } from "../lib/uiScale";
import { t } from "../services/i18nService";

export type SceneName =
  | "job"
  | "work"
  | "me"
  | "ask"
  | "category"
  | "hidden"
  | "done";

type Icon = keyof typeof Ionicons.glyphMap;

// Размер «холста», в котором нарисована сценка; TabGuide вписывает его
// в свободное место целиком.
export const SCENE_WIDTH = ui(350);
export const SCENE_HEIGHT = ui(420);

const face = (id: string, size: number) => (
  <Image
    source={{ uri: DEMO_AVATARS[id] }}
    style={{ width: ui(size), height: ui(size), borderRadius: ui(size) / 2 }}
  />
);

const query = (key: string) => (
  <View style={styles.search}>
    <Ionicons name="search" size={20} color={C.storyAccent} />
    <Text style={styles.searchText}>{t(key)}</Text>
    <View style={styles.caret} />
  </View>
);

const person = (id: string, key: string, workIcon?: Icon) => (
  <View key={key} style={styles.person}>
    {face(id, 46)}
    <View style={styles.grow}>
      <Text style={styles.name}>{t(`guide.pic.${key}`)}</Text>
      <Text style={styles.small}>{t(`guide.pic.${key}Job`)}</Text>
      {workIcon && (
        <View style={styles.workRow}>
          <Ionicons name={workIcon} size={14} color={C.storyAccent} />
          <Text style={styles.workText}>{t(`guide.pic.${key}Org`)}</Text>
        </View>
      )}
    </View>
  </View>
);

const field = (label: string, value: string) => (
  <View key={label} style={styles.field}>
    <Text style={styles.small}>{t(label)}</Text>
    <Text style={styles.fieldText}>{t(value)}</Text>
  </View>
);

const chip = (label: string, on: boolean) => (
  <View key={label} style={[styles.chip, on && styles.chipOn]}>
    <Text style={[styles.chipText, on && styles.chipTextOn]}>{t(label)}</Text>
  </View>
);

const head = (icon: Icon, label: string) => (
  <View style={styles.head}>
    <Ionicons name={icon} size={19} color={C.storyAccent} />
    <Text style={styles.headText}>{t(label)}</Text>
  </View>
);

type Scene = {
  screen: "people" | "form" | "wall"; // что на приглушённом экране
  tilt: number; // наклон карточки, градусы
  top: number; // где карточка по высоте
  hand: [number, number]; // куда показывает палец (в холсте)
  focus: () => ReactNode;
};

const SCENES: Record<SceneName, Scene> = {
  job: {
    screen: "people",
    tilt: -3,
    top: 118,
    hand: [286, 214],
    focus: () => (
      <>
        {query("guide.pic.q1")}
        {person("demo-u02", "p1")}
      </>
    ),
  },
  work: {
    screen: "people",
    tilt: 2.5,
    top: 112,
    hand: [276, 280],
    focus: () => (
      <>
        {query("guide.pic.q2")}
        {person("demo-u07", "p2", "business-outline")}
      </>
    ),
  },
  me: {
    screen: "form",
    tilt: 3,
    top: 96,
    hand: [250, 282],
    focus: () => (
      <>
        {head("person-circle-outline", "guide.pic.form")}
        {field("guide.pic.formJob", "guide.pic.p1Job1")}
        {field("guide.pic.formCity", "guide.pic.formCities")}
        {field("guide.pic.formWork", "guide.pic.formOrg")}
      </>
    ),
  },
  ask: {
    screen: "form",
    tilt: -3,
    top: 92,
    hand: [282, 312],
    focus: () => (
      <>
        {head("create-outline", "newPost.title")}
        <View style={styles.types}>
          {chip("newPost.type.question", true)}
          {chip("newPost.type.offer", false)}
        </View>
        <View style={[styles.field, styles.tall]}>
          <Text style={styles.fieldText}>{t("guide.pic.ask")}</Text>
        </View>
      </>
    ),
  },
  category: {
    screen: "form",
    tilt: 2.5,
    top: 120,
    hand: [290, 232],
    focus: () => (
      <>
        {head("pricetag-outline", "guide.pic.category")}
        <View style={styles.types}>
          {chip("guide.pic.topic1", true)}
          {chip("guide.pic.topic2", false)}
          {chip("guide.pic.topic3", false)}
          {chip("guide.pic.topic4", false)}
        </View>
      </>
    ),
  },
  hidden: {
    screen: "form",
    tilt: -3,
    top: 92,
    hand: [290, 128],
    focus: () => (
      <>
        <View style={styles.switchRow}>
          <View style={styles.grow}>
            {head("lock-closed", "guide.pic.hidden")}
          </View>
          <View style={styles.switch}>
            <View style={styles.knob} />
          </View>
        </View>
        <Text style={[styles.small, styles.hiddenNote]}>
          {t("guide.pic.hiddenNote")}
        </Text>
        <View style={styles.field}>
          <Text style={styles.fieldText}>{t("guide.pic.hiddenText")}</Text>
        </View>
        <View style={styles.files}>
          {(["image-outline", "document-text-outline"] as const).map((icon) => (
            <View key={icon} style={styles.file}>
              <Ionicons name={icon} size={24} color={C.storyAccent} />
            </View>
          ))}
          <View style={[styles.file, styles.fileAdd]}>
            <Ionicons name="add" size={24} color={C.storyCaption} />
          </View>
        </View>
      </>
    ),
  },
  done: {
    screen: "wall",
    tilt: -2.5,
    top: 110,
    hand: [268, 238],
    focus: () => (
      <>
        <View style={styles.post}>
          {face("demo-u04", 40)}
          <Text style={[styles.fieldText, styles.grow]}>
            {t("guide.pic.solved")}
          </Text>
        </View>
        <View style={styles.finish}>
          <Ionicons name="checkmark-circle" size={20} color={C.onColor} />
          <Text style={styles.finishText}>{t("guide.pic.finish")}</Text>
        </View>
      </>
    ),
  },
};

// Приглушённый экран: узнаваемые очертания без подробностей.
function Backdrop({ kind }: { kind: Scene["screen"] }) {
  const line = (width: number, key?: number) => (
    <View key={key} style={[styles.ghostLine, { width: ui(width) }]} />
  );
  return (
    <View style={styles.ghost}>
      <Text style={styles.ghostTitle}>
        {t(
          kind === "people"
            ? "people.title"
            : kind === "form"
              ? "guide.pic.screenForm"
              : "guide.pic.screenWall",
        )}
      </Text>
      {[0, 1, 2, 3, 4].map((i) => (
        <View key={i} style={styles.ghostCard}>
          {kind !== "form" && <View style={styles.ghostFace} />}
          <View style={styles.grow}>
            {line(kind === "form" ? 70 : 110)}
            {line(kind === "form" ? 170 : 76)}
          </View>
        </View>
      ))}
    </View>
  );
}

// Рука — готовая 3D-иллюстрация (Fluent Emoji, лицензия MIT — см.
// assets/guide-hand.LICENSE.txt), рукав без узора (решение владельца).
// Кончик пальца на картинке 420×420 — в точке (24, 60).
const HAND_SIZE = 230;
const HAND_TIP = [(24 / 420) * HAND_SIZE, (60 / 420) * HAND_SIZE];

export default function GuideScene({ name }: { name: SceneName }) {
  const scene = SCENES[name];
  const pop = useRef(new Animated.Value(0)).current;
  const point = useRef(new Animated.Value(0)).current;

  // Карточка выезжает вперёд, следом подходит рука и «нажимает».
  useEffect(() => {
    const native = Platform.OS !== "web";
    pop.setValue(0);
    point.setValue(0);
    const play = Animated.sequence([
      Animated.spring(pop, {
        toValue: 1,
        friction: 7,
        tension: 60,
        useNativeDriver: native,
      }),
      Animated.timing(point, {
        toValue: 1,
        duration: 320,
        useNativeDriver: native,
      }),
    ]);
    play.start();
    return () => play.stop();
  }, [name, pop, point]);

  return (
    <View
      style={styles.scene}
      // Картинка только украшает: читалке экрана хватает текста под ней.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={styles.phone}>
        <Backdrop kind={scene.screen} />
        <Svg style={styles.fade} width={ui(274)} height={ui(424)}>
          <Defs>
            <LinearGradient id="storyFade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={C.storyMid} stopOpacity="0.30" />
              <Stop offset="0.55" stopColor={C.storyMid} stopOpacity="0.45" />
              <Stop offset="1" stopColor={C.storyMid} stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#storyFade)" />
        </Svg>
      </View>

      <Animated.View
        style={[
          styles.focus,
          {
            top: ui(scene.top),
            opacity: pop.interpolate({
              inputRange: [0, 0.4, 1],
              outputRange: [0, 1, 1],
              extrapolate: "clamp",
            }),
            transform: [
              { rotate: `${scene.tilt}deg` },
              {
                scale: pop.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.86, 1],
                }),
              },
            ],
          },
        ]}
      >
        {scene.focus()}
      </Animated.View>

      <Animated.View
        style={[
          styles.hand,
          {
            left: ui(scene.hand[0] - HAND_TIP[0]),
            top: ui(scene.hand[1] - HAND_TIP[1]),
            opacity: point,
            transform: [
              {
                translateX: point.interpolate({
                  inputRange: [0, 1],
                  outputRange: [46, 0],
                }),
              },
              {
                translateY: point.interpolate({
                  inputRange: [0, 1],
                  outputRange: [46, 0],
                }),
              },
            ],
          },
        ]}
      >
        <Image
          source={require("../assets/guide-hand.png")}
          style={styles.handPicture}
          fadeDuration={0}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { width: 350, height: 420 },
  grow: { flex: 1 },

  phone: {
    position: "absolute",
    top: 0,
    left: 40,
    width: 270,
    height: 420,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    overflow: "hidden",
    backgroundColor: C.storyScreen,
  },

  fade: { position: "absolute", top: -2, left: -2 },

  ghost: { padding: 16, paddingTop: 24 },
  ghostTitle: {
    fontFamily: "Philosopher_700Bold",
    fontSize: 23,
    color: C.storyTitle,
    textAlign: "center",
    marginBottom: 14,
  },
  ghostCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 64,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginBottom: 10,
    backgroundColor: C.storyCard,
  },
  ghostFace: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.storyField,
  },
  ghostLine: {
    height: 9,
    borderRadius: 5,
    marginVertical: 4,
    backgroundColor: C.storyField,
  },

  focus: {
    position: "absolute",
    left: 10,
    width: 330,
    padding: 16,
    gap: 12,
    borderRadius: 26,
    backgroundColor: C.storyCard,
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 14,
  },
  hand: { position: "absolute", elevation: 16 },
  handPicture: { width: HAND_SIZE, height: HAND_SIZE },

  search: {
    flexDirection: "row",
    alignItems: "center",
    height: 52,
    paddingHorizontal: 15,
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: C.storyAccent,
  },
  searchText: {
    fontSize: 18,
    fontWeight: "600",
    color: C.storyText,
    marginLeft: 10,
  },
  caret: {
    width: 2,
    height: 22,
    marginLeft: 3,
    backgroundColor: C.storyAccent,
  },

  person: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 11,
    borderRadius: 18,
    backgroundColor: C.storyField,
  },
  name: { fontSize: 16.5, fontWeight: "700", color: C.storyTitle },
  small: { fontSize: 14, lineHeight: 19, color: C.storyCaption },
  workRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 3,
  },
  workText: { fontSize: 14.5, fontWeight: "600", color: C.storyText },

  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  headText: { fontSize: 19, fontWeight: "700", color: C.storyTitle },

  field: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: C.storyField,
  },
  tall: { paddingBottom: 26 },
  fieldText: { fontSize: 15.5, lineHeight: 21, color: C.storyText },

  types: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: C.storyField,
  },
  chipOn: { backgroundColor: C.storyAccent },
  chipText: { fontSize: 15, color: C.storyText },
  chipTextOn: { color: C.onColor, fontWeight: "700" },

  switchRow: { flexDirection: "row", alignItems: "center" },
  switch: {
    width: 52,
    height: 31,
    borderRadius: 16,
    padding: 3,
    alignItems: "flex-end",
    backgroundColor: C.storyAccent,
  },
  knob: {
    width: 25,
    height: 25,
    borderRadius: 13,
    backgroundColor: C.storyCard,
  },
  hiddenNote: { marginTop: -4, marginRight: 60 },
  files: { flexDirection: "row", gap: 9 },
  file: {
    width: 60,
    height: 54,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.storyField,
  },
  fileAdd: {
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: C.storyLine,
  },

  post: { flexDirection: "row", alignItems: "center", gap: 11 },
  finish: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 50,
    borderRadius: 16,
    backgroundColor: C.storyAccent,
  },
  finishText: { fontSize: 16, fontWeight: "700", color: C.onColor },
});
