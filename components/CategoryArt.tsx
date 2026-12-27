// Фигурки по сфере деятельности вокруг аватарки (Веха 90).
//
// Решения владельца: у аватарки мельче и чаще, к краям плавно (по Гауссу)
// крупнее, реже и бледнее; к имени уходят в прозрачность и ниже строки
// возраста не спускаются — там тёкмет. Немного и крупно, а не много мелких.
// Расстановка всегда одна и та же для сферы: случайность — от её названия.
import { memo, useCallback, useMemo, useState } from "react";
import { LayoutChangeEvent, StyleSheet, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";

import { CATEGORY_ICONS } from "../lib/categoryIcons";
import { C, isDark } from "../lib/theme";

// Кольцо вокруг аватарки: зазор и толщина. Фигурки держатся от него
// подальше, чтобы не давили на фото.
const RING_GAP = 4;
const RING_LINE = 2;
const RING = RING_GAP + RING_LINE;
const CLEAR = 9;

type Box = { x: number; y: number; width: number; height: number };

// Экран сообщает, где у него аватарка и строки под ней.
export function useArtPlaces() {
  const [avatar, setAvatar] = useState<Box | null>(null);
  const [sub, setSub] = useState<Box | null>(null);
  const [age, setAge] = useState<Box | null>(null);
  const keep =
    (set: (fn: (old: Box | null) => Box | null) => void) =>
    (e: LayoutChangeEvent) => {
      const b = e.nativeEvent.layout;
      set((old) =>
        old &&
        Math.abs(old.x - b.x) < 0.5 &&
        Math.abs(old.y - b.y) < 0.5 &&
        Math.abs(old.width - b.width) < 0.5 &&
        Math.abs(old.height - b.height) < 0.5
          ? old
          : b,
      );
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const onAvatar = useCallback(keep(setAvatar), []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const onSub = useCallback(keep(setSub), []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const onAge = useCallback(keep(setAge), []);
  return { avatar, sub, age, onAvatar, onSub, onAge };
}

type Figure = { d: string; matrix: string; opacity: number; line: number };

function place(
  category: string,
  width: number,
  avatar: Box,
  bottom: number,
  top: number,
  sub: Box,
  nameHalf: number,
  subHalf: number,
  leftBusy: boolean,
): Figure[] {
  const icons = CATEGORY_ICONS[category] || CATEGORY_ICONS["Другое"];
  const R = avatar.width / 2;
  const cx = avatar.x + R;
  const cy = avatar.y + avatar.height / 2;

  let seed = 7;
  for (let i = 0; i < category.length; i++)
    seed = (seed * 31 + category.charCodeAt(i)) % 2147483647;
  seed = seed || 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // 1 у самой аватарки, плавно к 0 вдали.
  const gauss = (r: number) => Math.exp(-((r - R - 16) ** 2) / (2 * 78 * 78));
  const textTop = avatar.y + avatar.height;

  const placed: { x: number; y: number; s: number; r: number; k: number }[] =
    [];
  for (let r = R + RING + CLEAR + 6; r < R + 195; r += 0.8) {
    for (let q = 0; q < 14; q++) {
      const s = 15 + 17 * (1 - gauss(r));
      const h = s / 2;
      const a = random() * Math.PI * 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (r < R + RING + CLEAR + h || y + h > bottom || y - h < top + 4) continue;
      if (x < -h * 0.3 || x > width + h * 0.3) continue;
      // Имя, сфера с городом, возраст — каждая строка сама по себе: из-за
      // длинной сферы не должно пустеть место рядом с именем.
      const side = Math.abs(x - cx) - h;
      if (y + h > textTop + 4 && side < nameHalf) continue;
      if (y + h > sub.y && y - h < sub.y + sub.height && side < subHalf)
        continue;
      // «Назад» (сайт) слева и «⋮» справа
      if (y - h < top + 50 && ((leftBusy && x - h < 100) || x + h > width - 52))
        continue;
      if (
        placed.some(
          (p) => Math.hypot(p.x - x, p.y - y) < ((p.s + s) / 2) * 1.75 + 4,
        )
      )
        continue;
      // Одинаковые фигурки держим подальше друг от друга.
      let k = 0;
      let best = -1;
      icons.forEach((_, z) => {
        const gap =
          Math.min(
            999,
            ...placed
              .filter((p) => p.k === z)
              .map((p) => Math.hypot(p.x - x, p.y - y) / (p.s + s)),
          ) +
          random() * 0.4;
        if (gap > best) {
          best = gap;
          k = z;
        }
      });
      placed.push({ x, y, s, r, k });
    }
  }

  return placed.map((p) => {
    const g = gauss(p.r);
    const z = p.s / 24;
    const turn = (random() - 0.5) * 1.2;
    const c = Math.cos(turn) * z;
    const n = Math.sin(turn) * z;
    // поворот и размер вокруг середины клетки 24×24
    const tx = p.x - 12 * c + 12 * n;
    const ty = p.y - 12 * n - 12 * c;
    // На широком экране (сайт) рисунок тает, а не обрывается.
    const edge = width > 500 ? Math.min(1, (R + 195 - p.r) / 90) : 1;
    return {
      d: icons[p.k],
      matrix: `matrix(${[c, n, -n, c, tx, ty].map((v) => v.toFixed(3)).join(",")})`,
      opacity: (0.26 + 0.5 * g) * (isDark ? 0.75 : 1) * edge,
      line: (1.5 - 0.25 * g) / z,
    };
  });
}

function CategoryArt({
  category,
  places,
  hasAge,
  name,
  subInfo,
  nameSize,
  top,
  leftBusy = false,
}: {
  category?: string | null;
  places: Pick<ReturnType<typeof useArtPlaces>, "avatar" | "sub" | "age">;
  hasAge: boolean;
  name: string;
  subInfo: string;
  nameSize: number;
  top: number;
  leftBusy?: boolean;
}) {
  const [width, setWidth] = useState(0);
  const { avatar } = places;
  const last = hasAge ? places.age : places.sub;
  const bottom = last ? last.y + last.height : 0;

  // Половина ширины строк под аватаркой (с запасом).
  const nameHalf = (name.length * nameSize * 0.54) / 2 + 12;
  const subHalf = (subInfo.length * 7.4) / 2 + 5;

  const figures = useMemo(
    () =>
      width > 0 && avatar && places.sub && bottom > avatar.y
        ? place(
            category || "Другое",
            width,
            avatar,
            bottom,
            top,
            places.sub,
            nameHalf,
            subHalf,
            leftBusy,
          )
        : [],
    [
      category,
      width,
      avatar,
      places.sub,
      bottom,
      top,
      nameHalf,
      subHalf,
      leftBusy,
    ],
  );

  const fadeFrom = avatar ? avatar.y + avatar.height - 35 : 0;

  return (
    <View
      pointerEvents="none"
      style={art.layer}
      onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {figures.length > 0 && (
        <Svg width={width} height={bottom + 1}>
          <Defs>
            <LinearGradient id="artFade" x1="0" y1="0" x2="0" y2="1">
              {[0, 0.2, 0.4, 0.5, 0.6, 0.8, 1].map((q) => (
                <Stop
                  key={q}
                  offset={q}
                  stopColor={C.screen}
                  stopOpacity={q * q * (3 - 2 * q)}
                />
              ))}
            </LinearGradient>
            <LinearGradient id="artRing" x1="0" y1="0" x2="1" y2="1">
              <Stop offset={0} stopColor={C.avatarRing} />
              <Stop offset={1} stopColor={C.avatarRingLight} />
            </LinearGradient>
          </Defs>
          {figures.map((f, i) => (
            <Path
              key={i}
              d={f.d}
              transform={f.matrix}
              opacity={f.opacity}
              stroke={C.categoryArt}
              strokeWidth={f.line}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          ))}
          {/* Затухание к имени: сверху ложится цвет самого экрана. */}
          <Rect
            x={0}
            y={fadeFrom}
            width={width}
            height={bottom + 1 - fadeFrom}
            fill="url(#artFade)"
          />
          {avatar && (
            <Circle
              cx={avatar.x + avatar.width / 2}
              cy={avatar.y + avatar.height / 2}
              r={avatar.width / 2 + RING_GAP + RING_LINE / 2}
              fill="none"
              stroke="url(#artRing)"
              strokeWidth={RING_LINE}
            />
          )}
        </Svg>
      )}
    </View>
  );
}

const art = StyleSheet.create({
  layer: { position: "absolute", top: 0, left: 0, right: 0 },
});

export default memo(CategoryArt);
