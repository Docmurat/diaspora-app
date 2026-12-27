// ЭКСПЕРИМЕНТ «Переливы при наклоне»: контурные линии переливаются, как
// жук-бронзовка, когда телефон наклоняют в руках (или голограмма). Включение — lib/shimmer.ts.
//
// Как устроено, чтобы не грузить телефон: каждая линия нарисована ЗАРАНЕЕ
// в LAYERS одинаковых слоях, но цвета в них сдвинуты по кругу. При наклоне
// меняется только прозрачность слоёв, ничего не перерисовывается.
// Датчик наклона — из react-native-reanimated, он есть во всех сборках.
import { useIsFocused } from "@react-navigation/native";
import {
  createContext,
  memo,
  ReactNode,
  useContext,
  useEffect,
  useMemo,
} from "react";
import { Platform, StyleSheet, View, ViewStyle } from "react-native";
import Animated, {
  SensorType,
  SharedValue,
  useAnimatedReaction,
  useAnimatedSensor,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Stop,
} from "react-native-svg";

import { useShimmerOn } from "../lib/shimmer";
import { C, isDark } from "../lib/theme";
import { ui } from "../lib/uiScale";
import { Tekmet } from "./mingi";

export const LAYERS = [0, 1, 2, 3];
const EDGE = 1.1; // толщина рамки

// Цвета голограммы по кругу: изумруд, бирюза, синий, фиолет, светлый
// блик — и обратно. БЕЗ тёплых тонов (решение владельца 27.12).
const HUES = isDark
  ? ["#35D9A0", "#3FDCD0", "#58B4FF", "#7F8CFF", "#B682FF", "#D3C8FF", "#7FB2FF", "#45D6C8"]
  : ["#17A67C", "#17A3AE", "#2F84DC", "#5B68DE", "#8B54D6", "#A58BEA", "#4F8FE0", "#1FA5A0"];

const channels = HUES.map((h) =>
  [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
);

/** Цвет в точке круга (1 = полный оборот). */
export function beetle(phase: number): string {
  const p = (((phase % 1) + 1) % 1) * channels.length;
  const i = Math.floor(p);
  const a = channels[i % channels.length];
  const b = channels[(i + 1) % channels.length];
  return (
    "#" +
    a
      .map((v, k) =>
        Math.round(v + (b[k] - v) * (p - i))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}

const PhaseContext = createContext<SharedValue<number> | null>(null);

/** null — эффект выключен, рисуем обычные линии. */
export const useShimmer = () => useContext(PhaseContext);

function TiltSensor({ phase }: { phase: SharedValue<number> }) {
  const { sensor } = useAnimatedSensor(SensorType.GRAVITY, { interval: 16 });
  useAnimatedReaction(
    () => sensor.value,
    (g) => {
      const target = ((g.x || 0) * 1.0 + (g.y || 0) * 0.7) / 9.81;
      // сглаживаем дрожь руки
      phase.value += (target * 1.1 - phase.value) * 0.14;
    },
  );
  return null;
}

// Сайт: на телефоне — наклон, на компьютере — движение мыши.
function WebTilt({ phase }: { phase: SharedValue<number> }) {
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      phase.value = e.clientX / window.innerWidth + e.clientY / 1600;
    };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      const target = (e.gamma + e.beta * 0.7) / 70;
      phase.value += (target - phase.value) * 0.14;
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("deviceorientation", onTilt);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("deviceorientation", onTilt);
    };
  }, [phase]);
  return null;
}

/** Обернуть экран: внутри него линии могут переливаться. */
export function ShimmerArea({ children }: { children: ReactNode }) {
  const on = useShimmerOn();
  const focused = useIsFocused();
  const phase = useSharedValue(0);
  return (
    <PhaseContext.Provider value={on ? phase : null}>
      {on &&
        focused &&
        (Platform.OS === "web" ? (
          <WebTilt phase={phase} />
        ) : (
          <TiltSensor phase={phase} />
        ))}
      {children}
    </PhaseContext.Provider>
  );
}

/** Один слой: виден, когда круг цветов повёрнут к нему. */
export function ShimmerLayer({
  phase,
  index,
  style,
  children,
}: {
  phase: SharedValue<number>;
  index: number;
  style?: ViewStyle | ViewStyle[];
  children?: ReactNode;
}) {
  const visible = useAnimatedStyle(() => ({
    opacity: Math.max(
      0,
      Math.cos(2 * Math.PI * (phase.value - index / LAYERS.length)),
    ),
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, style, visible]}
    >
      {children}
    </Animated.View>
  );
}

/** Плавный перелив для SVG-линии: stroke="url(#id)". */
export function BeetleGradient({
  id,
  from,
  span,
}: {
  id: string;
  from: number;
  span: number;
}) {
  return (
    <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
      {[0, 0.25, 0.5, 0.75, 1].map((q) => (
        <Stop key={q} offset={q} stopColor={beetle(from + span * q)} />
      ))}
    </LinearGradient>
  );
}

/**
 * Рамка карточки: цвет плавно меняется вдоль самой линии. Снизу лежат
 * слои с переливом, а сверху — «крышка» цвета карточки, поэтому виден
 * только тонкий край. place — номер по порядку: перелив идёт волной вниз.
 */
export const ShimmerEdge = memo(function ShimmerEdge({
  place,
  radius = 18,
  inset = -0.75,
  cover = C.card,
  tint,
}: {
  place: number;
  radius?: number;
  inset?: number;
  cover?: string | null; // null — крышкой служит сама кнопка сверху
  tint?: string; // полупрозрачная заливка поверх крышки
}) {
  const phase = useShimmer();
  if (!phase) return null;
  const box = (d: number, r: number) => ({
    top: d,
    left: d,
    right: d,
    bottom: d,
    borderRadius: r,
  });
  const r = ui(radius);
  return (
    <>
      {LAYERS.map((i) => {
        const from = place * 0.07 + i / LAYERS.length;
        const line = `linear-gradient(115deg, ${[0, 0.25, 0.5, 0.75, 1]
          .map((q) => `${beetle(from + q * 0.55)} ${q * 100}%`)
          .join(", ")})`;
        return (
          <ShimmerLayer
            key={i}
            phase={phase}
            index={i}
            style={
              {
                ...box(inset, r),
                ...(Platform.OS === "web"
                  ? { backgroundImage: line }
                  : { experimental_backgroundImage: line }),
              } as ViewStyle
            }
          />
        );
      })}
      {cover && (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            box(inset + EDGE, r - EDGE),
            { backgroundColor: cover, overflow: "hidden" },
          ]}
        >
          {tint && (
            <View
              style={[StyleSheet.absoluteFill, { backgroundColor: tint }]}
            />
          )}
        </View>
      )}
    </>
  );
});

/** Тёкмет с переливом (или обычный, если эффект выключен). */
export function ShimmerTekmet({ style }: { style?: ViewStyle }) {
  const phase = useShimmer();
  const layers = useMemo(
    () =>
      LAYERS.map((i) => {
        const c = (x: number) => beetle(0.2 + x / 200 + i / LAYERS.length);
        return (
          <Svg
            key={i}
            width={ui(120)}
            height={ui(24)}
            viewBox="0 0 120 24"
          >
            <Defs>
              <BeetleGradient
                id={`tk${i}`}
                from={0.45 + i / LAYERS.length}
                span={0.45}
              />
            </Defs>
            <Path d="M4 12 L44 12" stroke={c(24)} strokeWidth={1.5} />
            <Circle
              cx={60}
              cy={12}
              r={9}
              fill="none"
              stroke={`url(#tk${i})`}
              strokeWidth={1.6}
            />
            <Path
              d="M60 6 L66 12 L60 18 L54 12 Z"
              fill="none"
              stroke={`url(#tk${i})`}
              strokeWidth={1.6}
              strokeLinejoin="round"
            />
            <Circle cx={60} cy={12} r={1.6} fill={c(60)} />
            <Path d="M76 12 L116 12" stroke={c(96)} strokeWidth={1.5} />
          </Svg>
        );
      }),
    [],
  );
  if (!phase) return <Tekmet style={style} />;
  return (
    <View style={[style, { width: ui(120), height: ui(24) }]}>
      {layers.map((svg, i) => (
        <ShimmerLayer key={i} phase={phase} index={i}>
          {svg}
        </ShimmerLayer>
      ))}
    </View>
  );
}
