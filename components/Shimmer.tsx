// ГОЛОГРАММА: контурные линии переливаются, как
// жук-бронзовка, когда телефон наклоняют в руках (или голограмма). Включение — lib/shimmer.ts.
//
// Как устроено, чтобы не грузить телефон: каждая линия нарисована ЗАРАНЕЕ
// в LAYERS одинаковых слоях, но цвета в них сдвинуты по кругу. При наклоне
// меняется только прозрачность слоёв, ничего не перерисовывается.
// Датчик наклона — из react-native-reanimated, он есть во всех сборках.
import {
  Feather,
  Ionicons,
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import { NavigationContext } from "@react-navigation/native";
import {
  cloneElement,
  ReactElement,
  ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  AppState,
  Platform,
  StyleProp,
  StyleSheet,
  TextStyle,
  View,
  ViewStyle,
} from "react-native";
import Animated, {
  makeMutable,
  SensorType,
  SharedValue,
  useAnimatedReaction,
  useAnimatedSensor,
  useAnimatedStyle,
} from "react-native-reanimated";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Stop,
} from "react-native-svg";

import { askTiltPermission, holoOn } from "../lib/shimmer";
import { C, isDark } from "../lib/theme";
import { ui } from "../lib/uiScale";

export const LAYERS = [0, 1, 2, 3];
const EDGE = 0.6; // толщина рамки (1.1 на телефоне казалась жирной)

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

// Наклон телефона, один на всё приложение (полный оборот цвета = 1).
const phase: SharedValue<number> | null = holoOn ? makeMutable(0) : null;

/** null — голограмма выключена, рисуем обычные линии. */
export const useShimmer = () => phase;

// Датчик: один на приложение. Мелкую дрожь пропускаем, чтобы на
// неподвижном телефоне ничего не пересчитывалось.
function TiltSensor({ value }: { value: SharedValue<number> }) {
  const { sensor } = useAnimatedSensor(SensorType.GRAVITY, { interval: 16 });
  useAnimatedReaction(
    () => sensor.value,
    (g) => {
      const target = (((g.x || 0) + (g.y || 0) * 0.7) / 9.81) * 1.1;
      const gap = target - value.value;
      if (Math.abs(gap) > 0.004) value.value += gap * 0.14;
    },
  );
  return null;
}

// Сайт: на телефоне — наклон, на компьютере — движение мыши.
function WebTilt({ value }: { value: SharedValue<number> }) {
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      value.value = e.clientX / window.innerWidth + e.clientY / 1600;
    };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      const target = (e.gamma + e.beta * 0.7) / 70;
      value.value += (target - value.value) * 0.14;
    };
    // iPhone: после перезагрузки страницы разрешение нужно подтвердить
    // ещё раз — с первым касанием, обычно уже без вопроса.
    window.addEventListener("touchend", askTiltPermission, { once: true });
    window.addEventListener("mousemove", onMove);
    window.addEventListener("deviceorientation", onTilt);
    return () => {
      window.removeEventListener("touchend", askTiltPermission);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("deviceorientation", onTilt);
    };
  }, [value]);
  return null;
}

/** Стоит один раз в app/_layout.tsx. Приложение свёрнуто — датчик молчит. */
export function HoloSensor() {
  const [awake, setAwake] = useState(true);
  useEffect(() => {
    if (!phase) return;
    const sub = AppState.addEventListener("change", (state) =>
      setAwake(state === "active"),
    );
    return () => sub.remove();
  }, []);
  if (!phase || !awake) return null;
  return Platform.OS === "web" ? (
    <WebTilt value={phase} />
  ) : (
    <TiltSensor value={phase} />
  );
}

// Экран, закрытый другим экраном, не переливается — бережём телефон.
function useOnTop(): boolean {
  const navigation = useContext(NavigationContext);
  const [top, setTop] = useState(() => navigation?.isFocused() ?? true);
  useEffect(() => {
    if (!navigation) return;
    setTop(navigation.isFocused());
    const a = navigation.addListener("focus", () => setTop(true));
    const b = navigation.addListener("blur", () => setTop(false));
    return () => {
      a();
      b();
    };
  }, [navigation]);
  return top;
}

type LayerProps = {
  phase: SharedValue<number>;
  index: number; // номер слоя, а для swing — место в волне (0…1)
  swing?: boolean; // экономный перелив: один слой поверх неподвижного
  style?: ViewStyle | ViewStyle[];
  children?: ReactNode;
};

function MovingLayer({ phase, index, swing, style, children }: LayerProps) {
  const visible = useAnimatedStyle(() => {
    const wave = swing
      ? 0.5 + 0.5 * Math.cos(2 * Math.PI * (phase.value - index))
      : Math.cos(2 * Math.PI * (phase.value - index / 4));
    return { opacity: Math.max(0, wave) };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, style, visible]}
    >
      {children}
    </Animated.View>
  );
}

/** Один слой: виден, когда круг цветов повёрнут к нему. */
export function ShimmerLayer(props: LayerProps) {
  const top = useOnTop();
  if (top) return <MovingLayer {...props} />;
  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        props.style,
        { opacity: props.swing ? 0.5 : props.index === 0 ? 1 : 0 },
      ]}
    >
      {props.children}
    </View>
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

// Соседи получают соседние места — перелив идёт волной.
let nextPlace = 0;
const usePlace = () => useState(() => (nextPlace++ * 0.07) % 1)[0];

// Переливаются только обычные зелёно-серые линии. Выбранное, красное,
// янтарное и серое «завершено» остаются как есть.
const LINES = new Set(
  Object.entries(C)
    .filter(([name]) => /^(line\d+|accentLine35)$/.test(name))
    .map(([, color]) => color),
);

const gradient = (from: number) => {
  const css = `linear-gradient(115deg, ${[0, 0.25, 0.5, 0.75, 1]
    .map((q) => `${beetle(from + q * 0.55)} ${q * 100}%`)
    .join(", ")})`;
  return (
    Platform.OS === "web"
      ? { backgroundImage: css }
      : { experimental_backgroundImage: css }
  ) as ViewStyle;
};

/**
 * Перелив для рамки: ставится ПЕРВЫМ внутри блока, of — тот же style, что
 * у самого блока (форму, фон и рамку берёт оттуда). Снизу — цвет, сверху
 * «крышка» цвета блока, виден только тонкий край.
 * rich — полный перелив в 4 слоя (карточка участника, свой профиль);
 * still — без движения (старые сообщения в чате).
 */
export function HoloEdge(props: {
  of: StyleProp<ViewStyle>;
  rich?: boolean;
  still?: boolean;
}) {
  return phase ? <Edge {...props} phase={phase} /> : null;
}

function Edge({
  of,
  rich,
  still,
  phase,
}: {
  of: StyleProp<ViewStyle>;
  rich?: boolean;
  still?: boolean;
  phase: SharedValue<number>;
}) {
  const place = usePlace();
  const block = StyleSheet.flatten(of) || {};
  if (!LINES.has(block.borderColor as string)) return null;

  const inset =
    block.overflow === "hidden" ? 0 : -(Number(block.borderWidth) || 0);
  const corners = (less: number) => {
    const out: Record<string, number> = {};
    for (const [key, value] of Object.entries(block))
      if (/^border.*Radius$/.test(key) && typeof value === "number")
        out[key] = Math.max(0, value - less);
    return out;
  };
  const box = (d: number, less: number): ViewStyle => ({
    top: d,
    left: d,
    right: d,
    bottom: d,
    ...corners(less),
    // сайт: иначе слои ложатся поверх текста в поле ввода
    ...(Platform.OS === "web" ? { zIndex: -1 } : {}),
  });

  const fill = block.backgroundColor as string | undefined;
  const solid = !fill || fill.startsWith("#");

  return (
    <>
      {rich ? (
        LAYERS.map((i) => (
          <ShimmerLayer
            key={i}
            phase={phase}
            index={i}
            style={{ ...box(inset, 0), ...gradient(place + i / LAYERS.length) }}
          />
        ))
      ) : (
        <>
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              box(inset, 0),
              gradient(place),
            ]}
          />
          {!still && (
            <ShimmerLayer
              swing
              phase={phase}
              index={place}
              style={{ ...box(inset, 0), ...gradient(place + 0.5) }}
            />
          )}
        </>
      )}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          box(inset + EDGE, EDGE),
          {
            backgroundColor: solid ? fill || C.card : C.screen,
            overflow: "hidden",
          },
        ]}
      >
        {!solid && (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: fill }]} />
        )}
      </View>
    </>
  );
}

// ── ЗНАЧКИ ──────────────────────────────────────────────────────────────
// Подменяем в одном месте (patchIcons ниже), экраны ничего не знают.
const BRIGHT = new Set<string>([C.accent, C.title, C.text, C.textSoft]);
const CALM = new Set<string>([
  C.iconIdle,
  C.tabIdle,
  C.textHint,
  C.textFaint,
  C.textMuted,
  C.caption,
]);

function HoloIcon({
  icon,
  phase,
}: {
  icon: ReactElement<any>;
  phase: SharedValue<number>;
}) {
  const place = usePlace();
  const { style, color } = icon.props;
  const { textAlign, ...rest } = (StyleSheet.flatten(style) || {}) as TextStyle;
  const align: ViewStyle = textAlign === "center" ? { alignItems: "center" } : {};
  return (
    <View
      style={[
        rest as ViewStyle,
        align,
        !BRIGHT.has(color) && { opacity: 0.62 },
      ]}
    >
      {cloneElement(icon, { style: undefined, color: beetle(place) })}
      <ShimmerLayer swing phase={phase} index={place} style={align}>
        {cloneElement(icon, {
          ref: null,
          style: undefined,
          color: beetle(place + 0.45),
        })}
      </ShimmerLayer>
    </View>
  );
}

/** Вызывается один раз при запуске, только если голограмма включена. */
export function patchIcons() {
  if (!phase) return;
  for (const Icon of [Ionicons, Feather, MaterialCommunityIcons] as any[]) {
    const render = Icon?.prototype?.render;
    if (typeof render !== "function") continue;
    Icon.prototype.render = function () {
      const icon = render.call(this);
      const color = icon?.props?.color;
      return icon?.props?.name && (BRIGHT.has(color) || CALM.has(color)) ? (
        <HoloIcon icon={icon} phase={phase} />
      ) : (
        icon
      );
    };
  }
}

/** Тёкмет с переливом; ставит его сам Tekmet из components/mingi.tsx. */
export function ShimmerTekmet({ style }: { style?: ViewStyle }) {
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
            <Path d="M4 12 L44 12" stroke={c(24)} strokeWidth={1.2} />
            <Circle
              cx={60}
              cy={12}
              r={9}
              fill="none"
              stroke={`url(#tk${i})`}
              strokeWidth={1.35}
            />
            <Path
              d="M60 6 L66 12 L60 18 L54 12 Z"
              fill="none"
              stroke={`url(#tk${i})`}
              strokeWidth={1.35}
              strokeLinejoin="round"
            />
            <Circle cx={60} cy={12} r={1.6} fill={c(60)} />
            <Path d="M76 12 L116 12" stroke={c(96)} strokeWidth={1.2} />
          </Svg>
        );
      }),
    [],
  );
  if (!phase) return null;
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
