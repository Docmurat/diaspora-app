// ВСЕ ЦВЕТА ПРИЛОЖЕНИЯ — В ОДНОМ МЕСТЕ (Веха 89, 27.12.2026).
//
// В экранах цвет пишется именем: backgroundColor: C.card, color: C.text.
// Имя говорит, ДЛЯ ЧЕГО цвет, а не какой он. Поэтому белая карточка (card)
// и белый текст на зелёной кнопке (onColor) — разные имена, хотя сейчас
// цвет один: в тёмной теме карточка потемнеет, а текст останется белым.
// Новый экран: брать подходящее по смыслу имя отсюда, цвет руками не писать.
//
// Осознанно НЕ здесь: public/index.html и manifest.json (до запуска
// программы), app.json, огонёк уведомлений в services/nativePushService.ts.

import { Appearance, Platform } from "react-native";

const light = {
  // ── ФОН ЭКРАНОВ
  screen: "#FFFFFF", // обычный экран (формы, списки)
  screenLive: "#F4FAF4", // живой фон с пятнами
  screenLiveAlt: "#F3F8F4", // пустой фон «Доступ ограничен»
  chatBg: "#F4FAF4", // лента переписки
  pageOutside: "#E9EDEB", // сайт: поля вокруг колонки приложения
  topBar: "#FFFFFF", // шапка с аватаркой и колокольчиком
  header: "#FFFFFF", // шапка переписки

  // ── КАРТОЧКИ, ОКНА, ПОЛЯ
  card: "#FFFFFF", // карточка, строка списка
  cardFocused: "#F2FAF5", // карточка, к которой привело уведомление
  cardPast: "#F7F9F8", // прошедшее мероприятие
  closedFill: "#F3F4F4", // завершённый пост
  commentFill: "#F7FAF7", // комментарий
  soft: "#F4FAF4", // мягкий блок внутри экрана
  menu: "#FFFFFF", // всплывающее меню, список, окно
  panel: "#FFFFFF", // парящая панель: вкладки, ввод сообщения
  field: "rgba(255,255,255,0.95)", // поле ввода
  fieldSolid: "#FFFFFF", // поле ввода без просвета
  buttonPlain: "#FFFFFF", // кнопка без заливки
  bubbleTheirs: "#FFFFFF", // чат: сообщение собеседника
  bubbleTheirsSoft: "rgba(255,255,255,0.95)", // обращения: сообщение другой стороны
  imageStub: "#EAF4EE", // место картинки, пока она грузится
  imageStubSoft: "#EEF5F1", // то же, фото команды
  chipSoft: "#EAF4EE", // плашка даты в афише
  cropBack: "#EDF5EF", // обрезка фото: подложка
  qrBox: "#FFFFFF", // подложка QR-кода — всегда белая

  // ── ТЕКСТ И ЗНАЧКИ
  title: "#3F6B5B", // заголовки, имена, главные значки
  text: "#2F4A3C", // основной текст
  textSoft: "#4E7364", // второстепенный текст
  caption: "#719686", // подписи капсом
  textMuted: "#7E988B", // приглушённый текст
  textFaint: "#96AC9E", // бледный текст, ссылки «Назад»
  textHint: "#8FA79A", // подсказки, время
  placeholder: "#8FA79A", // подсказка внутри поля
  actionText: "#5D8C78", // «Ответить» под комментарием
  chatSeenText: "#7A8F84", // «Прочитано» в чате
  closedText: "#6B7570", // текст у завершённого поста
  closedName: "#3F6B5B", // имя автора в завершённом посте
  closedBody: "#2F4A3C", // сам текст завершённого поста
  iconIdle: "#A8BDB1", // неяркие значки, стрелки
  iconOff: "#B9C8BF", // выключенный значок
  quoteMark: "#9FC5AF", // кавычка в «О себе»
  onColor: "#FFFFFF", // текст и значки НА цветной кнопке
  onColorSoft: "rgba(255,255,255,0.85)", // то же, бледнее (время, размер файла)
  onColorSoft90: "rgba(255,255,255,0.9)", // то же, подпись

  // ── ФИРМЕННЫЙ ЗЕЛЁНЫЙ
  accent: "#69B78D", // значки, крутилки, возраст
  accentFill: "rgba(105,183,141,0.92)", // заливка кнопок и выбранных пилюль
  accentSolid: "#69B78D", // плотная заливка и рамка
  bubbleMine: "rgba(105,183,141,0.92)", // чат: моё сообщение
  tabUnderline: "rgba(105,183,141,0.9)", // черта под «Все / Избранные»

  // ── МАРКЕРЫ «НОВОЕ»
  marker: "rgba(105,183,141,1)", // точка и кружок с числом
  badgeCount: "rgba(105,183,141,0.92)", // число непрочитанных в списке чатов
  markerText: "#FFFFFF", // число внутри кружка
  markerEdge: "#FFFFFF", // окантовка маркера
  markerOnAccent: "#3F6B5B", // точка на выбранной (зелёной) пилюле

  // ── ПАНЕЛЬ ВКЛАДОК
  tabActive: "#3F6B5B", // открытая вкладка
  tabIdle: "#A8BDB1", // остальные

  // ── ОПАСНОЕ, ПРЕДУПРЕЖДЕНИЯ, РОЗОВОЕ
  dangerText: "#C05B4D", // ошибка, удаление
  dangerTextDeep: "#A2543F", // то же, темнее
  dangerFill: "#C05B4D", // красная кнопка, счётчик колокольчика
  dangerFill90: "rgba(192,91,77,0.9)", // красная карточка «Объявление»
  warnText: "#A87A2A", // чип «Предложение»
  warnTextDeep: "#9A6C16", // чип «Смена имени»
  warnIcon: "#E0A33E", // значок предупреждения
  warnFill: "#E0A33E", // янтарная кнопка
  pinkText: "#A85A72", // «Помочь проекту»
  pinkTextSoft: "#BC93A2", // подпись под ней
  pinkFill: "rgba(247,205,216,0.55)", // заливка этой кнопки
  pinkEdge: "rgba(219,143,163,0.65)", // её рамка

  // ── НЕДОСТУПНОЕ, ПЕРЕКЛЮЧАТЕЛИ
  disabledFill: "#E1E8E4", // серая кнопка
  disabledEdge: "#D3DDD7", // её рамка
  avatarOff: "#B9C8BF", // кружок удалённого участника
  closedEdge: "#D7DCD9", // рамка плашки «Завершено»
  switchOn: "#9FD4B4",
  switchOff: "#D6E4DA",
  switchOnAlt: "#A8D8C0", // модерация
  switchOffAlt: "#DCE7E0", // модерация
  switchThumbOn: "#69B78D",
  switchThumbOff: "#FFFFFF",
  switchThumbOffAlt: "#F4FAF4", // модерация
  switchTrackOff: "#D7DCD9", // переключатель на Стене
  switchKnob: "#FFFFFF", // его кружок

  // ── СТЕКЛО
  glass50: "rgba(255,255,255,0.5)",
  glass55: "rgba(255,255,255,0.55)",
  glass75: "rgba(255,255,255,0.75)",
  glass85: "rgba(255,255,255,0.85)",
  glassEdge: "rgba(255,255,255,0.85)", // светлая рамка зелёных кнопок и фото

  // ── ПОВЕРХ ФОТО И ЭКРАНА
  photoBack: "rgba(0,0,0,0.94)", // просмотр фото: фон
  photoButton: "rgba(255,255,255,0.14)",
  photoToast: "rgba(255,255,255,0.92)",
  photoShade45: "rgba(47,74,60,0.45)", // «+N» на миниатюре
  photoShade70: "rgba(47,74,60,0.7)", // крестик на фото
  photoRemoveEdge: "#FFFFFF",
  onPhoto: "#FFFFFF",
  onPhotoSoft: "rgba(255,255,255,0.85)",
  cropEdge: "rgba(255,255,255,0.9)", // обрезка фото: рамка круга
  overlay45: "rgba(31,52,42,0.45)", // затемнение под окном
  overlay55: "rgba(31,58,47,0.55)",
  overlay88: "rgba(31,58,47,0.88)",
  toast92: "rgba(63,107,91,0.92)", // плашка «Нет соединения»
  toast94: "rgba(63,107,91,0.94)", // плашка «Скопировано»
  onToast: "#FFFFFF",

  // ── РИСУНКИ
  tekmet: "#9FC5AF",
  tekmetLine: "#CBE2D3",
  chatPattern: "#5D8C78", // горы в чате
  categoryArt: "#69B78D", // фигурки по сфере вокруг аватарки
  avatarRing: "#5FB186", // кольцо вокруг аватарки: слева вверху
  avatarRingLight: "#A9DFC2", // оно же: справа внизу
  qrInk: "#1F3A2E", // QR-код — всегда тёмный
  blob1: "#A8D8C0", // пятна живого фона
  blob2: "#C2E3CF",
  blob3: "#DFEFE3",
  blob4: "#B7DEC8",
  blob5: "#CDE8D6",

  // ── ТЕНИ
  shadowAccent: "#69B78D",
  shadowDeep: "#3F6B5B",
  // «Истории» Поиска и Стены (TabGuide): одинаковы во всех темах
  storyTop: "#2A7A5B", // фон сверху вниз
  storyMid: "#0F3A2B",
  storyBottom: "#081E16",
  storyText2: "rgba(255,255,255,0.86)", // текст на фоне
  storyBar: "rgba(255,255,255,0.32)", // полоски вверху
  storyScreen: "#EEF6F1", // приглушённый телефон
  storyCard: "#FFFFFF", // карточка впереди
  storyField: "#EEF4F0",
  storyTitle: "#1F4A39",
  storyText: "#24382F",
  storyCaption: "#6C8478",
  storyLine: "#B9CCC1",
  storyAccent: "#3E9A70",

  boxShadowFrame: "0 0 24px rgba(27, 67, 50, 0.10)", // сайт: рамка колонки
  boxShadowPanel: "0 8px 24px rgba(63,107,91,0.18)", // сайт: панель вкладок
  boxShadowSpinner: "0 3px 10px rgba(63,107,91,0.18)", // сайт: кружок обновления

  // ── ОКНО БРАУЗЕРА ВНУТРИ ПРИЛОЖЕНИЯ
  browserBar: "#FFFFFF",
  browserControls: "#3F6B5B",

  // ── ЛИНИИ И РАМКИ (число — плотность, %)
  line14: "rgba(93,140,120,0.14)",
  line18: "rgba(93,140,120,0.18)",
  line20: "rgba(93,140,120,0.2)",
  line22: "rgba(93,140,120,0.22)",
  line28: "rgba(93,140,120,0.28)",
  line35: "rgba(93,140,120,0.35)",
  line45: "rgba(93,140,120,0.45)",
  line55: "rgba(93,140,120,0.55)",

  // ── ЗЕЛЁНЫЕ: Tint — лёгкая заливка, Line — рамка
  accentLine25: "rgba(105,183,141,0.25)",
  accentLine28: "rgba(105,183,141,0.28)",
  accentLine35: "rgba(105,183,141,0.35)",
  accentLine40: "rgba(105,183,141,0.4)",
  accentLine45: "rgba(105,183,141,0.45)",
  accentLine55: "rgba(105,183,141,0.55)",
  accentLine92: "rgba(105,183,141,0.92)",
  accentTint07: "rgba(105,183,141,0.07)",
  accentTint08: "rgba(105,183,141,0.08)",
  accentTint10: "rgba(105,183,141,0.10)",
  accentTint12: "rgba(105,183,141,0.12)",
  accentTint13: "rgba(105,183,141,0.13)",
  accentTint14: "rgba(105,183,141,0.14)",
  accentTint16: "rgba(105,183,141,0.16)",
  accentTint18: "rgba(105,183,141,0.18)",
  accentTint22: "rgba(105,183,141,0.22)",

  // ── СВЕТЛАЯ ЗАЛИВКА НА ЗЕЛЁНОМ
  onAccentTint20: "rgba(255,255,255,0.2)",
  onAccentTint25: "rgba(255,255,255,0.25)",
  onAccentTint28: "rgba(255,255,255,0.28)",

  // ── СЕРО-ЗЕЛЁНАЯ ЗАЛИВКА
  neutralTint06: "rgba(93,140,120,0.06)",
  neutralTint08: "rgba(93,140,120,0.08)",
  neutralTint10: "rgba(93,140,120,0.10)",

  // ── КРАСНЫЕ
  dangerLine25: "rgba(192,91,77,0.25)",
  dangerLine35: "rgba(192,91,77,0.35)",
  dangerLine40: "rgba(192,91,77,0.4)",
  dangerLine45: "rgba(192,91,77,0.45)",
  dangerLine50: "rgba(192,91,77,0.5)",
  dangerLine55: "rgba(192,91,77,0.55)",
  dangerLine90: "rgba(192,91,77,0.9)",
  dangerTint06: "rgba(192,91,77,0.06)",
  dangerTint07: "rgba(192,91,77,0.07)",
  dangerTint08: "rgba(192,91,77,0.08)",
  dangerTint10: "rgba(192,91,77,0.10)",
  dangerTint12: "rgba(192,91,77,0.12)",
  dangerTint14: "rgba(192,91,77,0.14)",

  // ── ЯНТАРНЫЕ
  warnLine40: "rgba(224,163,62,0.4)",
  warnLine55: "rgba(224,163,62,0.55)",
  warnTint08: "rgba(224,163,62,0.08)",
  warnTint12: "rgba(224,163,62,0.12)",
  warnTint14: "rgba(224,163,62,0.14)",

  // ── ЧИПЫ МОДЕРАЦИИ И ЗАВЕРШЁННОГО
  grayLine55: "rgba(113,150,134,0.55)",
  grayTint12: "rgba(113,150,134,0.12)",
  darkLine45: "rgba(47,74,60,0.45)",
  darkTint10: "rgba(47,74,60,0.10)",
  closedLine32: "rgba(134,142,138,0.32)",
  closedTint14: "rgba(126,152,139,0.14)",
};

export type Palette = typeof light;

// ТЁМНЫЕ ТЕМЫ (Веха 89, этап 2). Обе собираются одинаково из короткого
// набора ниже: темнее или светлее целиком — менять в этом наборе.
type DarkBase = {
  screen: string; // фон экрана
  outside: string; // сайт: поля вокруг колонки
  chat: string; // лента переписки
  soft: string; // мягкий блок
  closed: string; // завершённый пост
  card: string; // карточки, поля
  panel: string; // меню, парящие панели
  stub: string; // место картинки, серые заливки
  theirs: string; // сообщение собеседника
  mine: string; // моё сообщение
  title: string;
  text: string;
  textSoft: string;
  caption: string;
  faint: string;
  line: string; // цвет рамок «r,g,b»
  lineK: number; // их заметность
  blobs: [string, string, string, string, string];
};

function makeDark(b: DarkBase): Palette {
  const line = (a: number) => `rgba(${b.line},${(a * b.lineK).toFixed(3)})`;
  const green = (a: number) => `rgba(121,199,156,${a})`;
  const red = (a: number) => `rgba(232,143,129,${a})`;
  const amber = (a: number) => `rgba(230,187,112,${a})`;
  const FILL = "#37805C"; // зелёная кнопка: белый текст на ней читается
  const MARK = "#F2994A"; // маркер «новое» — оранжевый (решение владельца)
  const OFF = "#7F8F87";

  return {
    ...light, // просмотр фото, QR-код и текст на кнопках — как в светлой

    screen: b.screen,
    screenLive: b.screen,
    screenLiveAlt: b.screen,
    chatBg: b.chat,
    pageOutside: b.outside,
    topBar: b.screen, // без полосы (решение владельца)
    header: b.card,

    card: b.card,
    cardFocused: b.panel,
    cardPast: b.soft,
    // Завершённое — нейтрально-серое, СВЕТЛЕЕ обычной карточки: на
    // тёмном фоне иначе не видно, что пост в архиве (27.12).
    closedFill: b.closed,
    commentFill: b.card,
    soft: b.soft,
    menu: b.panel,
    panel: b.panel,
    field: b.card,
    fieldSolid: b.card,
    buttonPlain: b.card,
    bubbleTheirs: b.theirs,
    bubbleTheirsSoft: b.theirs,
    imageStub: b.stub,
    imageStubSoft: b.stub,
    chipSoft: green(0.15),
    cropBack: b.stub,

    title: b.title,
    text: b.text,
    textSoft: b.textSoft,
    caption: b.caption,
    textMuted: b.caption,
    textFaint: b.faint,
    textHint: b.faint,
    placeholder: b.faint,
    actionText: b.title,
    chatSeenText: b.caption,
    closedText: "#B3B8B6",
    closedName: "#A9AEAC",
    closedBody: "#A9AEAC",
    iconIdle: b.faint,
    iconOff: OFF,
    quoteMark: "#6E9C84",

    accent: "#79C79C",
    accentFill: FILL,
    accentSolid: "#3A8761",
    bubbleMine: b.mine,
    tabUnderline: "#79C79C",

    marker: MARK,
    badgeCount: MARK,
    markerText: "#2A1703",
    markerEdge: b.panel,
    markerOnAccent: "#FFC48A",

    tabActive: b.title,
    tabIdle: b.faint,

    dangerText: "#E88F81",
    dangerTextDeep: "#F0A093",
    dangerFill: "#B5503F",
    dangerFill90: "#B5503F",
    warnText: "#E6BB70",
    warnTextDeep: "#E6BB70",
    warnIcon: "#E6BB70",
    warnFill: "#9A6A1C",
    pinkText: "#F0A9BC",
    pinkTextSoft: "#C793A2",
    pinkFill: "rgba(219,143,163,0.16)",
    pinkEdge: "rgba(240,169,188,0.40)",

    disabledFill: b.stub,
    disabledEdge: line(0.28),
    avatarOff: "#5E6F66",
    closedEdge: "rgba(255,255,255,0.14)",
    switchOn: "#2F6B4E",
    switchOff: "#46574E",
    switchOnAlt: "#2F6B4E",
    switchOffAlt: "#46574E",
    switchThumbOn: "#79C79C",
    switchThumbOff: "#C6D2CB",
    switchThumbOffAlt: "#C6D2CB",
    switchTrackOff: "#46574E",
    switchKnob: "#E8F0EB",

    glass50: `rgba(${b.line},0.09)`,
    glass55: `rgba(${b.line},0.09)`,
    glass75: `rgba(${b.line},0.11)`,
    glass85: b.card,
    glassEdge: "rgba(255,255,255,0.14)",

    onAccentTint28: "rgba(0,0,0,0.20)", // число на выбранной вкладке
    overlay45: "rgba(0,0,0,0.62)",
    overlay55: "rgba(0,0,0,0.62)",
    overlay88: "rgba(3,7,5,0.92)",
    toast92: "#47806A",
    toast94: "#47806A",

    tekmet: "#6E9C84",
    tekmetLine: "#3D5B4B",
    chatPattern: "#8FC4AA",
    categoryArt: "#8FC4AA",
    avatarRing: "#4FA67C",
    avatarRingLight: "#A5DDBF",
    blob1: b.blobs[0],
    blob2: b.blobs[1],
    blob3: b.blobs[2],
    blob4: b.blobs[3],
    blob5: b.blobs[4],

    shadowAccent: "#000000",
    shadowDeep: "#000000",
    boxShadowFrame: "0 0 24px rgba(0,0,0,0.45)",
    boxShadowPanel: "0 8px 24px rgba(0,0,0,0.45)",
    boxShadowSpinner: "0 3px 10px rgba(0,0,0,0.45)",

    browserBar: b.panel,
    browserControls: b.title,

    line14: line(0.14),
    line18: line(0.18),
    line20: line(0.2),
    line22: line(0.22),
    line28: line(0.28),
    line35: line(0.3),
    line45: line(0.38),
    line55: line(0.47),
    accentLine25: green(0.2),
    accentLine28: green(0.22),
    accentLine35: green(0.28),
    accentLine40: green(0.32),
    accentLine45: green(0.36),
    accentLine55: green(0.44),
    accentLine92: "#4C9A73",
    accentTint07: green(0.09),
    accentTint08: green(0.11),
    accentTint10: green(0.14),
    accentTint12: green(0.16),
    accentTint13: green(0.18),
    accentTint14: green(0.19),
    accentTint16: green(0.22),
    accentTint18: green(0.24),
    accentTint22: green(0.3),
    neutralTint06: line(0.07),
    neutralTint08: line(0.09),
    neutralTint10: line(0.11),
    dangerLine25: red(0.2),
    dangerLine35: red(0.28),
    dangerLine40: red(0.32),
    dangerLine45: red(0.36),
    dangerLine50: red(0.4),
    dangerLine55: red(0.44),
    dangerLine90: red(0.72),
    dangerTint06: red(0.08),
    dangerTint07: red(0.09),
    dangerTint08: red(0.11),
    dangerTint10: red(0.14),
    dangerTint12: red(0.16),
    dangerTint14: red(0.19),
    warnLine40: amber(0.32),
    warnLine55: amber(0.44),
    warnTint08: amber(0.11),
    warnTint12: amber(0.16),
    warnTint14: amber(0.19),
    grayLine55: line(0.44),
    grayTint12: line(0.13),
    darkLine45: line(0.36),
    darkTint10: line(0.11),
    closedLine32: "rgba(255,255,255,0.12)",
    closedTint14: "rgba(255,255,255,0.12)",
  };
}

const green = makeDark({
  screen: "#12231A",
  outside: "#0B1711",
  chat: "#0F1F17",
  soft: "#172B20",
  closed: "#303433",
  card: "#1B3226",
  panel: "#233F30",
  stub: "#2A4637",
  theirs: "#1F382B",
  mine: "#317553",
  title: "#BFE3CF",
  text: "#E4EEE8",
  textSoft: "#C0D2C8",
  caption: "#9BB5A8",
  faint: "#96B0A2",
  line: "150,200,175",
  lineK: 0.75,
  blobs: ["#1F4F3A", "#1C4433", "#22483A", "#1F4A37", "#1D4031"],
});

const black = makeDark({
  screen: "#0B0D0C",
  outside: "#000000",
  chat: "#080A09",
  soft: "#111413",
  closed: "#2B2D2C",
  card: "#161918",
  panel: "#1E2220",
  stub: "#272C29",
  theirs: "#1B1F1D",
  mine: "#2A6146",
  title: "#C9E4D6",
  text: "#E8ECEA",
  textSoft: "#C6CFCA",
  caption: "#A2AFA8",
  faint: "#8E9B95",
  line: "215,235,225",
  lineK: 0.5,
  blobs: ["#16332A", "#132A21", "#152B23", "#143026", "#12261E"],
});

// ── ВЫБОР ТЕМЫ (Настройки → «Тема») ─────────────────────────────────────
// Как и размер (lib/uiScale.ts): читаем один раз, мгновенно, до первого
// экрана; новая тема действует после перезапуска. Телефон — файл
// ui-theme.txt, сайт — localStorage «mingi-theme» (его же читает
// public/index.html, чтобы страница не мигала белым: менять вместе).
// Не выбирали или любая ошибка — светлая.

export type ThemeChoice = "light" | "green" | "black" | "system";

const WEB_KEY = "mingi-theme";

function themeFile() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { File, Paths } = require("expo-file-system");
  return new File(Paths.document, "ui-theme.txt");
}

function readTheme(): ThemeChoice {
  try {
    let saved: string | null = null;
    if (Platform.OS === "web") {
      saved =
        typeof window === "undefined"
          ? null
          : window.localStorage.getItem(WEB_KEY);
    } else {
      const file = themeFile();
      saved = file.exists ? file.textSync().trim() : null;
    }
    return saved === "green" || saved === "black" || saved === "system"
      ? saved
      : "light";
  } catch {
    return "light";
  }
}

export function saveTheme(choice: ThemeChoice): boolean {
  try {
    if (Platform.OS === "web") window.localStorage.setItem(WEB_KEY, choice);
    else themeFile().write(choice);
    return true;
  } catch (e) {
    console.log("Тема не сохранилась:", e);
    return false;
  }
}

function phoneIsDark(): boolean {
  try {
    return Appearance.getColorScheme() === "dark";
  } catch {
    return false;
  }
}

export const currentTheme: ThemeChoice = readTheme();

// «Как в телефоне»: тёмный режим телефона — тёмно-зелёная тема.
const shown =
  currentTheme === "system"
    ? phoneIsDark()
      ? "green"
      : "light"
    : currentTheme;

export const C: Palette =
  shown === "green" ? green : shown === "black" ? black : light;

export const isDark = shown !== "light";

// Часы и значки вверху экрана: на светлом фоне тёмные, на тёмном светлые.
export const barStyle: "light" | "dark" = isDark ? "light" : "dark";

// Размытие под «стеклом».
export const blurTint: "light" | "dark" = barStyle === "light" ? "dark" : "light";
