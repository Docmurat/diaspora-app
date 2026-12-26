// САЙТ (в том числе «Минги-Тау» с экрана «Домой» на iPhone): жест
// «потяни вниз — обнови» (27.12.2026). На телефонах его даёт система,
// в браузере нет — делаем сами.
//
// Подставляется вместо RefreshControl (lib/usePullRefresh.tsx): список
// react-native-web сам передаёт сюда style и себя как children.
//
// Правила, чтобы ничего не сломать:
//  • жест начинается, только если список стоит в самом верху и палец
//    пошёл ВНИЗ; вбок, вверх, двумя пальцами — не вмешиваемся;
//  • сдвигаем сам список, а не страницу; отпустили — сдвиг убирается
//    полностью;
//  • мышью (компьютер) не работает — только касанием.

import { ReactNode, useEffect, useRef } from "react";
import { StyleProp, View, ViewStyle } from "react-native";
import { C } from "../lib/theme";

const TRIGGER = 58; // столько надо вытянуть, чтобы обновить
const MAX = 96;
const HOLD = 52; // где список ждёт, пока грузится
const START = 8; // меньше — ещё не жест, а дрожание пальца

export default function WebPullRefresh({
  refreshing,
  onRefresh,
  style,
  children,
}: {
  refreshing: boolean;
  onRefresh: () => void;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const wrapRef = useRef<View>(null);
  const spinnerRef = useRef<View>(null);
  const live = useRef({ refreshing, onRefresh });
  live.current = { refreshing, onRefresh };
  const settleRef = useRef<() => void>(() => {});

  useEffect(() => {
    const wrap = wrapRef.current as any as HTMLElement | null;
    const spinner = spinnerRef.current as any as HTMLElement | null;
    if (!wrap?.addEventListener || !spinner) return;

    const list = () =>
      Array.from(wrap.children).find((el) => el !== spinner) as
        | HTMLElement
        | undefined;

    let startX = 0;
    let startY = 0;
    let state: "idle" | "ready" | "pulling" = "idle";
    let pull = 0;
    let waiting = false; // отпустили, идёт обновление
    let resetTimer: ReturnType<typeof setTimeout> | undefined;

    const show = (distance: number, smooth: boolean) => {
      const el = list();
      const ease = smooth ? "transform 0.22s ease-out" : "none";
      if (el) {
        el.style.transition = ease;
        el.style.transform = `translateY(${distance}px)`;
      }
      spinner.style.transition = smooth
        ? "transform 0.22s ease-out, opacity 0.22s"
        : "none";
      spinner.style.opacity = String(Math.min(1, distance / TRIGGER));
      spinner.style.transform = `translateY(${distance - 44}px) rotate(${distance * 4}deg)`;
    };

    const close = () => {
      waiting = false;
      pull = 0;
      show(0, true);
      clearTimeout(resetTimer);
      // Возвращаем списку его собственные стили.
      resetTimer = setTimeout(() => {
        const el = list();
        if (el && state === "idle" && !waiting) {
          el.style.transition = "";
          el.style.transform = "";
        }
      }, 260);
    };
    settleRef.current = () => {
      if (waiting) close();
    };

    // Внутри списка есть своё поле или окошко, уже прокрученное вниз.
    const innerScrolled = (target: EventTarget | null) => {
      const el = list();
      let node = target as HTMLElement | null;
      while (node && node !== el && node !== wrap) {
        if (node.scrollTop > 0) return true;
        node = node.parentElement;
      }
      return false;
    };

    const onStart = (e: TouchEvent) => {
      state = "idle";
      if (waiting || live.current.refreshing || e.touches.length !== 1) return;
      const el = list();
      if (!el || el.scrollTop > 0 || innerScrolled(e.target)) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      state = "ready";
    };

    const onMove = (e: TouchEvent) => {
      if (state === "idle") return;
      if (e.touches.length !== 1) {
        if (state === "pulling") close();
        state = "idle";
        return;
      }
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;

      if (state === "ready") {
        if (dy < 0 || Math.abs(dx) > Math.max(START, dy)) {
          state = "idle"; // листают вниз или вбок — это не наш жест
          return;
        }
        // Не даём iPhone начать собственную «резинку».
        if (e.cancelable) e.preventDefault();
        if (dy < START) return;
        state = "pulling";
      }

      if (e.cancelable) e.preventDefault();
      // Чем дальше, тем туже.
      pull = Math.max(0, Math.min(MAX, (dy - START) * 0.5));
      show(pull, false);
    };

    const onEnd = () => {
      if (state !== "pulling") {
        state = "idle";
        return;
      }
      state = "idle";
      if (pull < TRIGGER) {
        close();
        return;
      }
      waiting = true;
      show(HOLD, true);
      live.current.onRefresh();
    };

    const onCancel = () => {
      if (state === "pulling") close();
      state = "idle";
    };

    wrap.addEventListener("touchstart", onStart, { passive: true });
    wrap.addEventListener("touchmove", onMove, { passive: false });
    wrap.addEventListener("touchend", onEnd);
    wrap.addEventListener("touchcancel", onCancel);
    return () => {
      clearTimeout(resetTimer);
      wrap.removeEventListener("touchstart", onStart);
      wrap.removeEventListener("touchmove", onMove);
      wrap.removeEventListener("touchend", onEnd);
      wrap.removeEventListener("touchcancel", onCancel);
    };
  }, []);

  // Загрузка закончилась — список возвращается. Полсекунды кружок видно
  // всегда, иначе при быстрой сети кажется, что ничего не произошло.
  const startedRef = useRef(0);
  useEffect(() => {
    if (refreshing) {
      startedRef.current = Date.now();
      return;
    }
    const left = Math.max(0, 500 - (Date.now() - startedRef.current));
    const timer = setTimeout(() => settleRef.current(), left);
    return () => clearTimeout(timer);
  }, [refreshing]);

  return (
    <View ref={wrapRef} style={style}>
      <View ref={spinnerRef} pointerEvents="none" style={spinnerStyle}>
        <View style={refreshing ? [ringStyle, spinStyle] : ringStyle} />
      </View>
      {children}
    </View>
  );
}

const spinnerStyle: any = {
  position: "absolute",
  top: 6,
  left: "50%",
  marginLeft: -16,
  width: 32,
  height: 32,
  borderRadius: 16,
  alignItems: "center",
  justifyContent: "center",
  backgroundColor: C.panel,
  opacity: 0,
  zIndex: 5,
  boxShadow: C.boxShadowSpinner,
};

const ringStyle: any = {
  width: 18,
  height: 18,
  borderRadius: 9,
  borderWidth: 2.5,
  borderColor: C.accentLine25,
  borderTopColor: C.accentSolid,
};

const spinStyle: any = {
  animationKeyframes: {
    from: { transform: "rotate(0deg)" },
    to: { transform: "rotate(360deg)" },
  },
  animationDuration: "0.8s",
  animationIterationCount: "infinite",
  animationTimingFunction: "linear",
};
