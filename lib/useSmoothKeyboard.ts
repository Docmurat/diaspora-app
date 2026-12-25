// ПЛАВНАЯ КЛАВИАТУРА для экранов «лента + поле ввода внизу»
// (чат и пост Стены). Проверена владельцем в чате 25.12.2026.
//
// Как было: пока клавиатура ехала, лента СЖИМАЛАСЬ на каждом кадре, и тут
// же её докручивали вниз. Но Android выполняет команду «прокрутить» РАНЬШЕ
// нового размера: прокрутка упиралась в старый край, лента отставала на
// кадр-другой и догоняла рывком.
// Как теперь: размер ленты НЕ меняется вообще. Поле ввода едет сдвигом
// (translateY), а в ленте, под последним сообщением, ОДИН раз — до начала
// движения — появляется пустой запас высотой с клавиатуру, и лента
// прокручивается в него кадр в кадр с полем.
// ⚠️ KeyboardAvoidingView и любые отступы/высоты, меняющиеся на каждом
// кадре, на эти экраны НЕ возвращать.
//
// Подключение (см. app/chat.tsx, app/help-post.tsx):
//   • рамка под шапкой        → onLayout={(e) => kb.onBodyLayout(e)}
//   • Reanimated.ScrollView   → ref={kb.scrollViewRef}, kb.setViewport(h)
//     в onLayout, kb.onScrollTo(y) в onScroll
//   • содержимое ленты в View → kb.setContent(h) в onLayout
//   • после него              → <Reanimated.View style={kb.spacerStyle} />
//   • поле ввода              → <Reanimated.View style={[…, kb.dockStyle]}>

import { useRef } from "react";
import type { LayoutChangeEvent } from "react-native";
import {
  useKeyboardHandler,
  useReanimatedFocusedInput,
  useWindowDimensions,
} from "react-native-keyboard-controller";
import {
  runOnJS,
  scrollTo,
  useAnimatedRef,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";

// Ближе этого к низу — считаем, что человек читает последние сообщения.
const NEAR_BOTTOM = 120;
// Воздух между полем внутри ленты (жалоба) и тем, что под ним.
const FOCUS_GAP = 24;

type Options = {
  // Сколько пустого места под полем ввода (запас под системную полоску)
  // прячется за открытой клавиатурой.
  hiddenGap: number;
  // Лента при открытии экрана стоит внизу (чат) или вверху (пост).
  startsAtBottom: boolean;
};

export function useSmoothKeyboard({ hiddenGap, startsAtBottom }: Options) {
  const scrollViewRef = useAnimatedRef<any>();
  const { height: windowH } = useWindowDimensions();
  const { input: focusedInput } = useReanimatedFocusedInput();

  const bodyTopSV = useSharedValue(0); // рамка под шапкой: верх и низ
  const bodyBottomSV = useSharedValue(0);
  const viewportSV = useSharedValue(0); // видимая высота ленты
  const contentSV = useSharedValue(0); // высота содержимого без запаса
  const offsetSV = useSharedValue(0); // где сейчас лента
  const openLiftSV = useSharedValue(0); // подъём при открытой клавиатуре
  const liftSV = useSharedValue(0); // на сколько поднято сейчас
  const spacerSV = useSharedValue(0); // запас под последним сообщением
  const startOffsetSV = useSharedValue(0);
  const startGapSV = useSharedValue(0); // сколько не хватало до низа
  const closeGapSV = useSharedValue(false); // добрать недостачу по дороге
  const anchorSV = useSharedValue(false);
  // Движение началось как положено (был onStart).
  const activeSV = useSharedValue(false);
  // Курсор в поле ВНУТРИ ленты: на сколько прокрутить, чтобы его видеть.
  const focusShiftSV = useSharedValue(0);

  // То же для JS.
  const movingRef = useRef(false);
  const liftRef = useRef(0); // подъём, когда всё встало
  const offsetRef = useRef(0);
  const viewportRef = useRef(0);
  const contentRef = useRef(0);
  const nearBottomRef = useRef(startsAtBottom);

  const setMoving = (moving: boolean, lift: number, target: number) => {
    movingRef.current = moving;
    liftRef.current = lift;
    // Страховка для телефонов с выключенной анимацией: там клавиатура
    // встаёт мгновенно, и прокрутка могла опередить появление запаса.
    if (!moving && lift > 0) {
      setTimeout(() => {
        if (!movingRef.current && offsetRef.current < target - 1) {
          scrollViewRef.current?.scrollTo({ y: target, animated: false });
        }
      }, 80);
    }
  };

  // Кадр движения: поднять поле и прокрутить ленту на столько же.
  const applyLift = (lift: number, progress: number) => {
    "worklet";
    liftSV.value = lift;
    const maxOffset = Math.max(0, contentSV.value + lift - viewportSV.value);
    let target: number;
    if (focusShiftSV.value > 0) {
      target = Math.min(
        startOffsetSV.value + focusShiftSV.value * progress,
        maxOffset,
      );
    } else if (anchorSV.value) {
      // Был у низа — остаётся у низа.
      const gap = closeGapSV.value
        ? startGapSV.value * (1 - progress)
        : startGapSV.value;
      target = Math.max(0, maxOffset - gap);
    } else {
      // Читал историю — лента стоит на месте (кроме случая, когда при
      // закрытии под ней кончается запас).
      target = Math.min(startOffsetSV.value, maxOffset);
    }
    if (Math.abs(target - offsetSV.value) > 0.1) {
      offsetSV.value = target;
      scrollTo(scrollViewRef, 0, target, false);
    }
  };

  // Начало движения: запомнить, где лента, и куда едем.
  const begin = (height: number) => {
    "worklet";
    activeSV.value = true;
    const opening = height > 0;
    const wasClosed = liftSV.value < 1;
    if (opening) {
      openLiftSV.value = Math.max(
        0,
        bodyBottomSV.value - (windowH - height) - hiddenGap,
      );
      spacerSV.value = Math.max(spacerSV.value, openLiftSV.value);
    }
    startOffsetSV.value = offsetSV.value;
    startGapSV.value = Math.max(
      0,
      contentSV.value + liftSV.value - viewportSV.value - offsetSV.value,
    );
    anchorSV.value = startGapSV.value <= NEAR_BOTTOM;
    closeGapSV.value = opening && wasClosed;

    const field = focusedInput.value;
    focusShiftSV.value =
      opening && field && field.parentScrollViewTarget !== -1
        ? Math.max(
            0,
            field.layout.absoluteY +
              field.layout.height +
              FOCUS_GAP -
              (bodyTopSV.value + viewportSV.value - openLiftSV.value),
          )
        : 0;
    // Поле внутри ленты уже на виду — ленту не трогаем.
    if (
      opening &&
      field &&
      field.parentScrollViewTarget !== -1 &&
      focusShiftSV.value === 0
    ) {
      anchorSV.value = false;
    }
    runOnJS(setMoving)(true, opening ? openLiftSV.value : 0, 0);
  };

  // ⚠️ 26.12.2026: когда поверх экрана открывается или закрывается окно
  // (просмотр фото — Modal), библиотека шлёт onMove и onEnd БЕЗ onStart,
  // просто «клавиатура закрыта». Положение ленты при этом не запомнено
  // (ноль или старое), и чат отскакивал в начало переписки. Поэтому:
  // клавиатура и так закрыта — ничего не делаем; иначе сначала begin().
  const ready = (height: number): boolean => {
    "worklet";
    if (activeSV.value) return true;
    if (height <= 0 && liftSV.value < 1) return false;
    begin(height);
    return true;
  };

  useKeyboardHandler(
    {
      onStart: (e) => {
        "worklet";
        begin(e.height);
      },
      onMove: (e) => {
        "worklet";
        if (!ready(e.height)) return;
        applyLift(openLiftSV.value * e.progress, e.progress);
      },
      onEnd: (e) => {
        "worklet";
        if (!ready(e.height)) return;
        const lift = e.height > 0 ? openLiftSV.value : 0;
        applyLift(lift, e.height > 0 ? 1 : 0);
        activeSV.value = false;
        focusShiftSV.value = 0;
        // Клавиатура закрылась — лента уже в прежнем положении, запас
        // под ней больше не виден, убираем.
        spacerSV.value = lift;
        runOnJS(setMoving)(false, lift, offsetSV.value);
      },
    },
    [windowH, hiddenGap],
  );

  const dockStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -liftSV.value }],
  }));
  const spacerStyle = useAnimatedStyle(() => ({ height: spacerSV.value }));
  // Для надписи по центру пустой ленты: половина подъёма.
  const centerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -liftSV.value / 2 }],
  }));

  return {
    scrollViewRef,
    dockStyle,
    spacerStyle,
    centerStyle,
    movingRef,
    liftRef,
    offsetRef,
    contentRef,
    nearBottomRef,
    onBodyLayout: (e: LayoutChangeEvent) => {
      const { y, height } = e.nativeEvent.layout;
      bodyTopSV.value = y;
      bodyBottomSV.value = y + height;
    },
    setViewport: (h: number) => {
      viewportRef.current = h;
      viewportSV.value = h;
    },
    // empty — в ленте только надпись по центру, прокручивать нечего.
    setContent: (h: number, empty = false) => {
      contentRef.current = h;
      contentSV.value = empty ? 0 : h;
    },
    // Событие прокрутки. false — клавиатура едет: положением ленты
    // управляет поток анимации, запоздалые события его не сбивают.
    onScrollTo: (y: number): boolean => {
      offsetRef.current = y;
      if (movingRef.current) return false;
      nearBottomRef.current =
        y + viewportRef.current >=
        contentRef.current + liftRef.current - NEAR_BOTTOM;
      offsetSV.value = y;
      return true;
    },
  };
}
