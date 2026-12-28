import {
  Philosopher_400Regular,
  Philosopher_700Bold,
  useFonts,
} from "@expo-google-fonts/philosopher";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Image,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import * as Haptics from "expo-haptics";
import Reanimated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, {
  Defs,
  LinearGradient,
  Path,
  Pattern,
  Rect,
  Stop,
} from "react-native-svg";

import { errorText } from "../services/errorService";
import {
  readDialogCache,
  removeDialogCache,
  saveDialogCache,
} from "../lib/chatCache";
import {
  DEMO_ME_ID,
  getDemoMessages,
  getDemoUser,
  isDemoId,
} from "../lib/demoData";
import ChatPhoto from "../components/ChatPhoto";
import PhotoFullscreen from "../components/PhotoFullscreen";
import { useOnline } from "../lib/offline";
import { openDocument } from "../lib/openDocument";
import { supabase } from "../lib/supabase";
import { useSmoothKeyboard } from "../lib/useSmoothKeyboard";
import { getOrCreateDirectChat } from "../services/chatService";
import { subscribeToChanges } from "../services/liveService";
import {
  ChatMessage,
  MESSAGES_PAGE,
  ReplyPreview,
  deleteMyMessage,
  EDIT_WINDOW_MS,
  editMyMessage,
  getAttachmentUrl,
  getMessages,
  getOlderMessages,
  markChatAsRead,
  sendAttachmentMessage,
  sendMessage,
} from "../services/messageService";
import { getMyProfile } from "../services/profileService";
import { hasMutualBlock } from "../services/userBlockService";

import { dateLocale, t, useLanguage } from "../services/i18nService";
import { getSessionUser } from "../lib/authFast";
import CachedImage from "../components/CachedImage";
import { readDraft, saveDraft } from "../lib/chatDrafts";
import { copyText } from "../lib/copyText";
import { oneRow, useWebAutoGrow } from "../lib/useWebAutoGrow";
import { ui } from "../lib/uiScale";
import { C, barStyle } from "../lib/theme";
import { HoloEdge } from "../components/Shimmer";

// Ключ запоминания фото переписки — путь файла в хранилище: одинаковый
// у живой ссылки и у переписки из памяти (24.12.2026).
function photoKey(path?: string | null): string | undefined {
  return path ? `chat-attachments/${path}` : undefined;
}

// Адрес-заглушка для фото из памяти: само фото берётся из памяти
// телефона по ключу; в сеть этот адрес не ведёт (без подписи сервер
// его не отдаст) — если фото в памяти нет, рамка просто пустая.
function photoFallbackUri(path: string): string {
  return `${process.env.EXPO_PUBLIC_SUPABASE_URL ?? ""}/storage/v1/object/sign/chat-attachments/${path}`;
}

type OtherProfile = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  avatar_path: string | null;
  is_deleted: boolean;
  last_seen_at: string | null;
};

// Размер файла человеческим языком («340 КБ», «2.4 МБ»).
function formatSize(bytes?: number | null) {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} ${t("chat.unit.kb")}`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} ${t("chat.unit.mb")}`;
}

export default function ChatScreen() {
  const lang = useLanguage(); // перерисовка при смене языка
  const params = useLocalSearchParams();
  const paramName = String(params.name || "");
  const otherUserId = String(params.userId || "");
  // Придуманный собеседник витрины демо-режима (lib/demoData):
  // переписка только для чтения, на сервер ничего не уходит.
  const isDemoDialog = isDemoId(otherUserId);
  const demoOffText =
    lang === "en"
      ? "Sending is turned off in demo mode"
      : "В демо-режиме отправка отключена";

  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });
  const insets = useSafeAreaInsets();

  const { width: winW, height: winH } = useWindowDimensions();

  // Плавная клавиатура: поле ввода и лента едут вместе с ней (устройство
  // и правила — в lib/useSmoothKeyboard.ts, общее с постом Стены).
  const kb = useSmoothKeyboard({
    hiddenGap: insets.bottom,
    startsAtBottom: true,
  });
  const scrollViewRef = kb.scrollViewRef;
  const unsubscribeRef = useRef<null | (() => void)>(null);
  const myUserIdRef = useRef<string>("");
  const chatIdRef = useRef<string>("");
  // «Очистить чат»: отметка на СВОЕЙ строке участника; сообщения старше
  // неё для меня невидимы, у собеседника всё остаётся.
  const clearedAtRef = useRef<string | null>(null);

  // Подгрузка истории при прокрутке вверх (как в Телеграме):
  // hasMoreRef — есть ли на сервере что-то старше показанного;
  // scrollOffsetRef / contentHeightRef — текущее положение ленты (kb);
  // pendingRestoreRef — «якорь», чтобы после вклейки старых сообщений
  // лента осталась на том же месте, а не прыгнула.
  const hasMoreRef = useRef(true);
  const loadingOlderRef = useRef(false);
  const scrollOffsetRef = kb.offsetRef;
  const contentHeightRef = kb.contentRef;
  // Лента стоит у последнего сообщения? Тогда при открытии клавиатуры
  // держим низ переписки на виду (как в Telegram), иначе не трогаем —
  // человек читает историю.
  const nearBottomRef = kb.nearBottomRef;
  // Плавность (24.12.2026): до какого момента лента «прилипает» к низу
  // без анимации (открытие чата, подмена памяти свежей перепиской) и
  // скрыта ли она, пока не встала на место — чтобы не было рывка
  // «сверху вниз» при открытии.
  const settleUntilRef = useRef(Number.POSITIVE_INFINITY);
  const [listReady, setListReady] = useState(false);
  const pendingRestoreRef = useRef<null | {
    prevHeight: number;
    prevOffset: number;
  }>(null);

  const [chatId, setChatId] = useState<string>("");
  const [input, setInput] = useState("");
  const textInputRef = useRef<TextInput>(null);
  // «Ответить» (25.12.2026): долгое нажатие на сообщение → меню → цитата
  // над полем ввода; в пузыре ответа цитата нажимается и ведёт к исходному.
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [messageMenu, setMessageMenu] = useState<{
    message: ChatMessage;
    mine: boolean;
    pageY: number;
  } | null>(null);
  // «Удалить» — вторым нажатием, чтобы не удалить случайно.
  const [deleteArmed, setDeleteArmed] = useState(false);
  const [flashId, setFlashId] = useState("");
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Где в ленте стоит каждое сообщение — чтобы прокрутить к исходному.
  const messageYRef = useRef(new Map<string, number>());
  // «Прочитано» (25.12.2026): когда собеседник последний раз открывал
  // этот чат (его last_read_at в chat_participants).
  const [peerReadAt, setPeerReadAt] = useState<string | null>(null);
  // Черновик (25.12.2026): неотправленный текст хранится на телефоне и
  // возвращается в поле при следующем открытии чата.
  // «Изменить» (Веха 87): правим это сообщение прямо в поле ввода. То,
  // что было в поле до этого, ждёт в beforeEditRef и потом вернётся.
  const [editing, setEditing] = useState<ChatMessage | null>(null);
  const beforeEditRef = useRef("");
  const inputRef = useRef("");
  // Черновиком сохраняем только свой новый текст, не правку.
  inputRef.current = editing ? beforeEditRef.current : input;
  useWebAutoGrow(textInputRef, input);
  const draftLoadedRef = useRef(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [sending, setSending] = useState(false);
  const [screenError, setScreenError] = useState("");
  const [otherProfile, setOtherProfile] = useState<OtherProfile | null>(null);
  // Собеседник скрыт правилами базы (вычищен чистильщиком или отключён
  // администрацией) — переписка остаётся читаемой, писать нельзя.
  const [otherUnavailable, setOtherUnavailable] = useState(false);
  // Блокировка закрывает переписку в обе стороны. Исключение — основатель.
  const [blocked, setBlocked] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // «Очистить чат» — вторым нажатием (Alert в браузере не работает).
  const [clearArmed, setClearArmed] = useState(false);
  // Тикает раз в минуту, чтобы подпись «в сети / был(а)…» не застывала.
  const [presenceTick, setPresenceTick] = useState(0);
  // Вложения: меню скрепки, крутилка отправки, ошибка плашкой
  // (Alert на вебе не работает — показываем текст над капсулой).
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [attachError, setAttachError] = useState("");
  // Веха 70: переписка показана из памяти телефона (без сети).
  const fromCacheRef = useRef(false);
  // Счётчик повторной загрузки, когда вернулась сеть.
  const [reconnectTick, setReconnectTick] = useState(0);
  const isOnline = useOnline();

  const headerName = useMemo(() => {
    const full = `${otherProfile?.first_name || ""} ${
      otherProfile?.last_name || ""
    }`.trim();

    if (full) return full;
    if (paramName) return paramName;
    return t("chats.deletedMember");
  }, [otherProfile, paramName, lang]);

  const groupedMessages = useMemo(() => {
    return messages.map((message) => ({
      ...message,
      mine: message.sender_id === myUserIdRef.current,
    }));
  }, [messages]);

  // Формула владельца: в сети → «в сети»; до 6 часов — точное время;
  // свыше 6 часов, но сегодня — «сегодня»; вчера — «вчера»; до недели —
  // «на неделе»; старше — «давно».
  const lastSeenLabel = useMemo(() => {
    void presenceTick; // пересчитываем по таймеру
    const raw = otherProfile?.last_seen_at;
    if (!raw) return "";

    const seen = new Date(raw);
    const now = new Date();
    const diffMs = now.getTime() - seen.getTime();

    if (diffMs < 3 * 60 * 1000) return t("chat.status.online");

    if (diffMs <= 6 * 60 * 60 * 1000) {
      return t("chat.status.seenAt", {
        "ЧЧ:ММ": seen.toLocaleTimeString(dateLocale(), {
          hour: "2-digit",
          minute: "2-digit",
        }),
      });
    }

    const startOfDay = (d: Date) =>
      new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const dayDiff = Math.round(
      (startOfDay(now) - startOfDay(seen)) / (24 * 60 * 60 * 1000),
    );

    if (dayDiff === 0) return t("chat.status.seenToday");
    if (dayDiff === 1) return t("chat.status.seenYesterday");
    if (dayDiff <= 7) return t("chat.status.seenWeek");
    return t("chat.status.seenLongAgo");
  }, [otherProfile, presenceTick, lang]);

  // Тихо перечитать last_seen_at собеседника (живое событие или таймер).
  const refreshOtherPresence = async () => {
    if (!otherUserId) return;
    try {
      const { data } = await supabase
        .from("users")
        .select(
          "id, first_name, last_name, avatar_path, is_deleted, last_seen_at",
        )
        .eq("id", otherUserId)
        .maybeSingle();
      if (data) setOtherProfile(data as OtherProfile);
    } catch {
      // не мешаем переписке
    }
  };

  // Пока диалог открыт, уведомления «Новое сообщение» от этого собеседника
  // не гасим, а СТИРАЕМ (Веха 65, решение владельца): то, что человек
  // видит глазами, не должно засорять список уведомлений — ни
  // непрочитанным, ни прочитанным. Заодно это сигнал почтальону пушей:
  // запись исчезла за 3 секунды → пуш о сообщении не отправляется.
  const muteThisChatNotifications = async () => {
    const myId = myUserIdRef.current;
    if (!myId || !otherUserId) return;
    try {
      await supabase
        .from("notifications")
        .delete()
        .eq("user_id", myId)
        .like("link", `/chat?userId=${otherUserId}%`);
    } catch {
      // правило базы «свои уведомления правит хозяин» уже стоит (delete)
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);

    return date.toLocaleTimeString(dateLocale(), {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const scrollToBottom = (animated = true) => {
    requestAnimationFrame(() => {
      scrollViewRef.current?.scrollToEnd({ animated });
    });
  };

  // Веха 70: запомнить диалог на телефоне (последние 50 сообщений).
  const otherProfileRef = useRef<OtherProfile | null>(null);
  const otherUnavailableRef = useRef(false);
  const peerReadAtRef = useRef<string | null>(null);
  const applyPeerRead = (readAt: string | null) => {
    peerReadAtRef.current = readAt;
    setPeerReadAt(readAt);
  };
  const persistDialog = (list: ChatMessage[]) => {
    if (!chatIdRef.current || !otherUserId) return;
    saveDialogCache(otherUserId, {
      chatId: chatIdRef.current,
      otherProfile: otherProfileRef.current,
      otherUnavailable: otherUnavailableRef.current,
      clearedAt: clearedAtRef.current,
      peerReadAt: peerReadAtRef.current,
      messages: list,
    });
  };

  // Тихая перезагрузка ХВОСТА ленты (образец Вехи 42): без крутилки,
  // при ошибке сети список не сбрасывается. Уже подгруженную старую
  // историю НЕ выбрасываем — подклеиваем свежий хвост к ней.
  const reloadMessages = async () => {
    const id = chatIdRef.current;
    if (!id) return;

    try {
      const fresh = await getMessages(id, clearedAtRef.current);

      setMessages((prev) => {
        if (fresh.length === 0) return prev.length === 0 ? prev : [];

        const freshIds = new Set(fresh.map((m) => m.id));
        const freshOldest = new Date(fresh[0].created_at).getTime();

        // Оставляем из прежнего списка только то, что старше свежего
        // хвоста и не дублируется, — история, догруженная прокруткой.
        const keptOlder = prev.filter(
          (m) =>
            !freshIds.has(m.id) &&
            new Date(m.created_at).getTime() < freshOldest,
        );

        const merged = [...keptOlder, ...fresh];
        persistDialog(merged);
        return merged;
      });

      await markChatAsRead(id);
      await muteThisChatNotifications();
    } catch {
      // Живое обновление само повторит попытку при следующем событии.
    }
  };

  // Догрузка более ранней страницы, когда лента доехала до верха.
  const loadOlderMessages = async () => {
    const id = chatIdRef.current;
    if (!id || loadingOlderRef.current || !hasMoreRef.current) return;

    const current = messages;
    if (current.length === 0) return;

    loadingOlderRef.current = true;
    setLoadingOlder(true);

    try {
      const older = await getOlderMessages(
        id,
        current[0].created_at,
        clearedAtRef.current,
      );

      if (older.length < MESSAGES_PAGE) {
        hasMoreRef.current = false; // дальше вглубь истории пусто
      }

      if (older.length > 0) {
        // Якорь: запоминаем высоту и положение, чтобы после вклейки
        // вернуть ленту ровно на то же место (см. onLayout переписки).
        pendingRestoreRef.current = {
          prevHeight: contentHeightRef.current,
          prevOffset: scrollOffsetRef.current,
        };
        setMessages((prev) => {
          const prevIds = new Set(prev.map((m) => m.id));
          const cleanOlder = older.filter((m) => !prevIds.has(m.id));
          return [...cleanOlder, ...prev];
        });
      }
    } catch {
      // не вышло — попробуем при следующем докручивании
    } finally {
      loadingOlderRef.current = false;
      setLoadingOlder(false);
    }
  };

  useEffect(() => {
    const initChat = async () => {
      if (isDemoId(otherUserId)) {
        const demoUser = getDemoUser(otherUserId);
        myUserIdRef.current = DEMO_ME_ID;
        const profile: OtherProfile | null = demoUser
          ? {
              id: demoUser.id,
              first_name: demoUser.first_name,
              last_name: demoUser.last_name,
              avatar_path: demoUser.avatar_path,
              is_deleted: false,
              // Азамат «в сети», остальные заходили пару часов назад.
              last_seen_at: new Date(
                Date.now() -
                  (otherUserId === "demo-u01" ? 0 : 2 * 60 * 60 * 1000),
              ).toISOString(),
            }
          : null;
        setOtherProfile(profile);
        otherProfileRef.current = profile;
        setMessages(getDemoMessages(otherUserId));
        hasMoreRef.current = false;
        setLoading(false);
        return;
      }

      // Веха 70: сначала — переписка из памяти телефона. Показываем её
      // сразу (и без сети тоже), а свежую догружаем с сервера поверх.
      const cached = fromCacheRef.current
        ? null
        : await readDialogCache(otherUserId);
      if (cached) {
        myUserIdRef.current = cached.userId;
        chatIdRef.current = cached.chatId;
        clearedAtRef.current = cached.clearedAt;
        otherProfileRef.current = cached.otherProfile;
        otherUnavailableRef.current = cached.otherUnavailable;
        setOtherProfile(cached.otherProfile);
        setOtherUnavailable(cached.otherUnavailable);
        applyPeerRead(cached.peerReadAt ?? null);
        setMessages(cached.messages);
        hasMoreRef.current = false; // без сети глубже не листаем
        fromCacheRef.current = true;
        setLoading(false);
      }

      try {
        if (!fromCacheRef.current) setLoading(true);
        setScreenError("");

        if (!otherUserId) {
          throw new Error(t("chat.error.noPeer"));
        }

        const {
          data: { user },
          error: authError,
        } = await getSessionUser();

        if (authError || !user?.id) {
          throw new Error(t("chat.error.noAuth"));
        }

        myUserIdRef.current = user.id;

        // Скорость (24.12.2026): анкету собеседника и проверку блокировки
        // спрашиваем у сервера ОДНОВРЕМЕННО, а не по очереди.
        const otherPromise = Promise.resolve(
          supabase
            .from("users")
            .select(
              "id, first_name, last_name, avatar_path, is_deleted, last_seen_at",
            )
            .eq("id", otherUserId)
            .maybeSingle(),
        );
        const relationPromise = Promise.all([
          hasMutualBlock(otherUserId),
          getMyProfile().catch(() => null),
        ]);
        // Ошибку каждой ветки разбираем ниже, на своём месте.
        otherPromise.catch(() => {});
        relationPromise.catch(() => {});

        // Анкета собеседника: имя, аватар, признак удаления. Если правила
        // базы её прячут (вычищен или отключён) — диалог только для чтения.
        try {
          const { data: other } = await otherPromise;

          if (other) {
            setOtherProfile(other as OtherProfile);
            otherProfileRef.current = other as OtherProfile;
            if ((other as OtherProfile).is_deleted) {
              setOtherUnavailable(true);
              otherUnavailableRef.current = true;
            }
          } else {
            setOtherUnavailable(true);
            otherUnavailableRef.current = true;
          }
        } catch {
          setOtherUnavailable(true);
          otherUnavailableRef.current = true;
        }

        // Личная блокировка: поле ввода пропадает без пояснений
        // (решение владельца, Веха 17).
        try {
          const [relation, myProfile] = await relationPromise;

          const isFounder = myProfile?.role === "owner";

          if (relation?.isAnyBlocked && !isFounder) {
            // Блокировка — переписку с телефона тоже убираем.
            removeDialogCache(otherUserId);
            setMessages([]);
            fromCacheRef.current = false;
            setBlocked(true);
            setLoading(false);
            return;
          }
        } catch {
          // Не удалось проверить блокировку — не мешаем чтению.
        }

        const directChatId = await getOrCreateDirectChat(otherUserId);
        chatIdRef.current = directChatId;
        setChatId(directChatId);

        // Скорость (24.12.2026): отметку «Очистить чат» и последние
        // сообщения берём ОДНОВРЕМЕННО; сообщения до отметки отсекаем
        // здесь, на телефоне (результат тот же, что фильтр на сервере).
        // 25.12.2026: тем же запросом узнаём, когда собеседник последний раз
        // открывал чат, — «Прочитано» появляется сразу вместе с перепиской.
        const [participants, rawMessages] = await Promise.all([
          (async () => {
            try {
              const { data: rows } = await supabase
                .from("chat_participants")
                .select("user_id, cleared_at, last_read_at")
                .eq("chat_id", directChatId);
              return (rows as any[] | null) || [];
            } catch {
              return [];
            }
          })(),
          getMessages(directChatId, null),
        ]);
        const clearedAt: string | null =
          participants.find((row) => row.user_id === user.id)?.cleared_at ||
          null;
        const peerRow = participants.find((row) => row.user_id === otherUserId);
        if (peerRow) applyPeerRead(peerRow.last_read_at || null);
        clearedAtRef.current = clearedAt;
        const clearedMs = clearedAt ? new Date(clearedAt).getTime() : 0;
        const initialMessages = clearedMs
          ? rawMessages.filter(
              (m) => new Date(m.created_at).getTime() > clearedMs,
            )
          : rawMessages;

        // Память на экране и человек её не листал — свежая переписка
        // встаёт на место без рывка (лента «прилипает» к низу).
        if (fromCacheRef.current && nearBottomRef.current) {
          settleUntilRef.current = Date.now() + 700;
        }
        setMessages(initialMessages);
        // Ровно полная страница и отметка очистки не отрезала ни одного —
        // на сервере, скорее всего, есть ещё.
        hasMoreRef.current =
          rawMessages.length >= MESSAGES_PAGE &&
          initialMessages.length === rawMessages.length;
        // Свежая переписка с сервера — запоминаем, память больше не нужна.
        fromCacheRef.current = false;
        persistDialog(initialMessages);
        // Переписка готова — крутилку убираем сразу, остальное фоном.
        setLoading(false);

        markChatAsRead(directChatId)
          .then(() => muteThisChatNotifications())
          .catch(() => {});
        // Отметку «прочитано» уже получили; не вышло — спросим ещё раз.
        if (!peerRow) refreshPeerRead();

        if (unsubscribeRef.current) {
          unsubscribeRef.current();
        }

        // Живое обновление через liveService (Веха 41): самолечение общее,
        // уникальное имя канала делает сама служба.
        unsubscribeRef.current = subscribeToChanges(
          "chat-dialog",
          [
            {
              table: "messages",
              filter: { column: "chat_id", value: directChatId },
            },
            // Запись собеседника: статус «в сети / был(а)…» меняется живьём
            // (сердцебиение пишет last_seen_at — приходит событие).
            { table: "users", filter: { column: "id", value: otherUserId } },
          ],
          () => {
            reloadMessages();
            refreshOtherPresence();
            refreshPeerRead();
          },
        );
      } catch (e) {
        // Переписка из памяти уже на экране — остаёмся на ней молча
        // (о сети скажет плашка «Нет соединения»).
        if (!fromCacheRef.current) {
          const message = errorText(e, t("chat.error.open"));
          setScreenError(message);
        }
      } finally {
        setLoading(false);
      }
    };

    initChat();

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, [otherUserId, reconnectTick]);

  // Сеть вернулась, а на экране переписка из памяти — догружаем свежую.
  useEffect(() => {
    if (isOnline && fromCacheRef.current) {
      setReconnectTick((n) => n + 1);
    }
  }, [isOnline]);

  useEffect(() => {
    const timer = setInterval(() => {
      setPresenceTick((t) => t + 1);
    }, 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!loading) {
      scrollToBottom(false);
      // Лента «прилипает» к низу ещё чуть-чуть (пока всё дорисуется)
      // и показывается, когда уже встала на место. Секунда — с запасом
      // для медленных телефонов и длинной переписки с фото.
      settleUntilRef.current = Date.now() + 1000;
      const timer = setTimeout(() => setListReady(true), 120);
      return () => clearTimeout(timer);
    }
  }, [loading]);

  // К низу прокручиваем ТОЛЬКО когда меняется ПОСЛЕДНЕЕ сообщение
  // (пришло/ушло новое). Вклейка старой истории сверху последнее не
  // меняет — лента остаётся на месте (якорь в onLayout переписки).
  const lastMessageId = messages.length ? messages[messages.length - 1].id : "";

  useEffect(() => {
    if (lastMessageId) {
      // Пока лента встаёт на место — без анимации (иначе виден «проезд»).
      scrollToBottom(Date.now() >= settleUntilRef.current);
    }
  }, [lastMessageId]);

  const handleClearChat = async () => {
    const id = chatIdRef.current;
    const myId = myUserIdRef.current;
    if (!id || !myId) return;

    try {
      const stamp = new Date().toISOString();
      const { error } = await supabase
        .from("chat_participants")
        .update({ cleared_at: stamp })
        .eq("chat_id", id)
        .eq("user_id", myId);

      if (!error) {
        clearedAtRef.current = stamp;
        setMessages([]);
        hasMoreRef.current = false; // старше отметки очистки не показываем
        persistDialog([]);
      }
    } catch {
      // не получилось — сообщения просто остаются на месте
    } finally {
      setClearArmed(false);
      setMenuOpen(false);
    }
  };

  // «Прочитано»: спрашиваем, когда собеседник последний раз открывал
  // чат. Одна короткая строка — дёшево.
  const refreshPeerRead = async () => {
    const id = chatIdRef.current;
    if (!id || isDemoDialog || !otherUserId) return;
    try {
      const { data } = await supabase
        .from("chat_participants")
        .select("last_read_at")
        .eq("chat_id", id)
        .eq("user_id", otherUserId)
        .maybeSingle();
      const readAt = ((data as any)?.last_read_at as string | null) || null;
      if (readAt !== peerReadAtRef.current) {
        applyPeerRead(readAt);
        // Запоминаем на телефоне — при следующем открытии будет сразу.
        setMessages((prev) => {
          persistDialog(prev);
          return prev;
        });
      }
    } catch {
      // не вышло — покажем в следующий раз
    }
  };

  // Под каким сообщением писать «Прочитано»: под ПОСЛЕДНИМ своим, если
  // собеседник открывал чат после него (как в Инстаграме).
  const seenMessageId = useMemo(() => {
    if (!peerReadAt) return "";
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.sender_id !== myUserIdRef.current) continue;
      if (m.is_deleted) return "";
      return new Date(peerReadAt).getTime() >=
        new Date(m.created_at).getTime()
        ? m.id
        : "";
    }
    return "";
  }, [messages, peerReadAt]);

  // Место под «Прочитано» держим под последним своим сообщением ВСЕГДА:
  // когда собеседник прочитает, слово появится, а лента не сдвинется.
  const lastOwnMessageId = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.sender_id === myUserIdRef.current) return m.is_deleted ? "" : m.id;
    }
    return "";
  }, [messages]);

  // Пока последнее своё ещё не прочитано — проверяем раз в 15 секунд,
  // чтобы «Прочитано» появилось, не выходя из чата.
  const lastIsMineUnread = useMemo(() => {
    const last = messages[messages.length - 1];
    return (
      !!last && last.sender_id === myUserIdRef.current && !seenMessageId
    );
  }, [messages, seenMessageId]);

  useEffect(() => {
    if (!lastIsMineUnread || isDemoDialog) return;
    const timer = setInterval(() => {
      if (AppState.currentState === "active") refreshPeerRead();
    }, 15 * 1000);
    return () => clearInterval(timer);
  }, [lastIsMineUnread]);

  // Черновик: достаём при открытии чата…
  useEffect(() => {
    if (isDemoDialog || !otherUserId) return;
    let alive = true;
    readDraft(otherUserId).then((draft) => {
      if (!alive) return;
      // Пока доставали, человек уже начал печатать — его текст главнее.
      if (draft && !inputRef.current) setInput(draft);
      draftLoadedRef.current = true;
    });
    return () => {
      alive = false;
      // …и сохраняем при выходе из чата (без задержки).
      if (draftLoadedRef.current) saveDraft(otherUserId, inputRef.current);
    };
  }, [otherUserId]);

  // …сохраняем, пока печатают (через полсекунды тишины)…
  useEffect(() => {
    if (isDemoDialog || !otherUserId || !draftLoadedRef.current) return;
    const timer = setTimeout(
      () => saveDraft(otherUserId, inputRef.current),
      500,
    );
    return () => clearTimeout(timer);
  }, [input, otherUserId]);

  // …и сразу, когда приложение сворачивают или закрывают.
  useEffect(() => {
    if (isDemoDialog || !otherUserId) return;
    const sub = AppState.addEventListener("change", (next) => {
      if (next !== "active" && draftLoadedRef.current) {
        saveDraft(otherUserId, inputRef.current);
      }
    });
    return () => sub.remove();
  }, [otherUserId]);

  const handleSend = async () => {
    if (isDemoDialog) {
      setAttachError(demoOffText);
      return;
    }
    if (sending || uploading || !chatId || !input.trim()) {
      return;
    }

    if (editing) {
      await saveEdit(editing);
      return;
    }

    const textToSend = input.trim();
    const replyTarget = replyTo;
    setInput("");
    setReplyTo(null);
    setSending(true);
    setAttachError("");

    try {
      await sendMessage(chatId, textToSend, replyTarget?.id);
      await markChatAsRead(chatId);
      await reloadMessages();
      refreshPeerRead();
    } catch {
      // Возвращаем текст в поле, чтобы не потерялся.
      setInput(textToSend);
      setReplyTo(replyTarget);
    } finally {
      setSending(false);
    }
  };

  const openMessageMenu = (
    message: ChatMessage,
    mine: boolean,
    pageY: number,
  ) => {
    if (message.is_deleted) return;
    if (Platform.OS !== "web") {
      Haptics.selectionAsync().catch(() => {});
    }
    setAttachMenuOpen(false);
    setDeleteArmed(false);
    setMessageMenu({ message, mine, pageY });
  };

  // Изменить можно своё текстовое сообщение в первые 5 минут.
  const canEdit = (message: ChatMessage, mine: boolean) =>
    mine &&
    canWrite &&
    !message.is_deleted &&
    !message.attachment_type &&
    Date.now() - new Date(message.created_at).getTime() < EDIT_WINDOW_MS;

  const startEdit = (message: ChatMessage) => {
    setMessageMenu(null);
    if (isDemoDialog) {
      setAttachError(demoOffText);
      return;
    }
    if (!editing) beforeEditRef.current = input;
    setReplyTo(null);
    setAttachError("");
    setEditing(message);
    setInput(message.text);
    setTimeout(() => textInputRef.current?.focus(), 60);
  };

  const stopEdit = () => {
    setEditing(null);
    setInput(beforeEditRef.current);
    beforeEditRef.current = "";
    setAttachError("");
  };

  const saveEdit = async (message: ChatMessage) => {
    const text = input.trim();
    if (text === message.text) {
      stopEdit();
      return;
    }
    setSending(true);
    setAttachError("");
    try {
      const result = await editMyMessage(message.id, text);
      if (result !== "ok") {
        // Правку не стираем: её можно скопировать и отправить заново.
        setAttachError(
          t(result === "late" ? "chat.edit.late" : "post.error.action"),
        );
        return;
      }
      setMessages((prev) => {
        const next = prev.map((m) => {
          if (m.id === message.id) {
            return { ...m, text, edited_at: new Date().toISOString() };
          }
          if (m.reply_to === message.id && m.replyPreview) {
            return { ...m, replyPreview: { ...m.replyPreview, text } };
          }
          return m;
        });
        persistDialog(next);
        return next;
      });
      stopEdit();
    } catch {
      setAttachError(t("post.error.action"));
    } finally {
      setSending(false);
    }
  };

  const startReply = (message: ChatMessage) => {
    setMessageMenu(null);
    if (editing) stopEdit();
    setReplyTo(message);
    // Дать полоске с цитатой встать на место, потом — клавиатуру.
    setTimeout(() => textInputRef.current?.focus(), 60);
    // Клавиатура уже открыта (или её нет — сайт): сами держим низ на виду.
    setTimeout(() => {
      if (nearBottomRef.current && !kb.movingRef.current) {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }
    }, 450);
  };

  // Удалить своё сообщение — у обоих. На его месте останется
  // «Сообщение удалено», цитаты этого сообщения тоже гаснут.
  const handleDeleteMessage = async (message: ChatMessage) => {
    setMessageMenu(null);
    if (isDemoDialog) {
      setAttachError(demoOffText);
      return;
    }
    try {
      await deleteMyMessage(message);
      if (replyTo?.id === message.id) setReplyTo(null);
      if (editing?.id === message.id) stopEdit();
      setMessages((prev) => {
        const next = prev.map((m) => {
          if (m.id === message.id) return { ...m, is_deleted: true, text: "" };
          if (m.reply_to === message.id && m.replyPreview) {
            return {
              ...m,
              replyPreview: { ...m.replyPreview, is_deleted: true, text: "" },
            };
          }
          return m;
        });
        persistDialog(next);
        return next;
      });
    } catch {
      setAttachError(t("post.error.action"));
    }
  };

  // Имя автора в цитате и её текст одной строкой.
  const replyAuthor = (senderId: string) =>
    senderId === myUserIdRef.current ? t("feedback.you") : headerName;
  const replySnippet = (m: ReplyPreview) => {
    if (m.is_deleted) return t("chat.msg.deleted");
    if (m.attachment_type === "image") return `📷 ${t("chat.attach.photo")}`;
    if (m.attachment_type === "file") {
      return `📎 ${m.attachment_name || t("chat.attach.file")}`;
    }
    return m.text.replace(/\s+/g, " ");
  };

  // Нажали на цитату — едем к исходному сообщению и на миг подсвечиваем.
  // Если оно старше загруженной части переписки, остаёмся на месте.
  const goToMessage = (id: string) => {
    const y = messageYRef.current.get(id);
    if (y === undefined) return;
    scrollViewRef.current?.scrollTo({ y: Math.max(0, y - 90), animated: true });
    setFlashId(id);
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    flashTimerRef.current = setTimeout(() => setFlashId(""), 1600);
  };
  useEffect(
    () => () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    },
    [],
  );

  // Общая отправка выбранного вложения: крутилка на скрепке,
  // ошибка — плашкой над капсулой (Alert на вебе не работает).
  const doSendAttachment = async (attachment: {
    kind: "image" | "file";
    uri: string;
    name: string;
    size?: number | null;
    mimeType?: string | null;
    webFile?: Blob | null;
  }) => {
    if (!chatId || uploading) return;

    setUploading(true);
    setAttachError("");

    try {
      await sendAttachmentMessage(chatId, attachment, replyTo?.id);
      setReplyTo(null);
      await markChatAsRead(chatId);
      await reloadMessages();
    } catch (e) {
      const message = errorText(e, t("chat.error.attach"));
      setAttachError(message);
    } finally {
      setUploading(false);
    }
  };

  const handlePickImage = async () => {
    setAttachMenuOpen(false);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 1,
        allowsMultipleSelection: false,
      });

      if (result.canceled || !result.assets?.[0]) return;

      const asset = result.assets[0];

      // Ужимаем фото ПЕРЕД отправкой (образец аватаров): до 1600 px по
      // длинной стороне + JPEG 80% — снимок с камеры в 3–4 МБ
      // превращается в сотни КБ без видимой потери. Если ужать не
      // вышло — шлём как есть, потолок 15 МБ подстрахует.
      let uploadUri = asset.uri;
      let uploadName = "photo.jpg";
      let uploadMime = "image/jpeg";
      let uploadSize: number | null = null;

      try {
        const w = asset.width || 0;
        const h = asset.height || 0;
        const longest = Math.max(w, h);
        const actions =
          longest > 1600
            ? [
                w >= h
                  ? { resize: { width: 1600 } }
                  : { resize: { height: 1600 } },
              ]
            : [];

        const shrunk = await ImageManipulator.manipulateAsync(
          asset.uri,
          actions,
          {
            compress: 0.8,
            format: ImageManipulator.SaveFormat.JPEG,
          },
        );
        uploadUri = shrunk.uri;
      } catch {
        uploadName = asset.fileName || "photo.jpg";
        uploadMime = asset.mimeType || "image/jpeg";
        uploadSize = asset.fileSize ?? null;
      }

      await doSendAttachment({
        kind: "image",
        uri: uploadUri,
        name: uploadName,
        size: uploadSize,
        mimeType: uploadMime,
        webFile: null,
      });
    } catch {
      setAttachError(t("chat.error.pickPhoto"));
    }
  };

  const handlePickDocument = async () => {
    setAttachMenuOpen(false);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.[0]) return;

      const asset = result.assets[0];
      await doSendAttachment({
        kind: "file",
        uri: asset.uri,
        name: asset.name || "file",
        size: asset.size ?? null,
        mimeType: asset.mimeType || null,
        webFile: (asset as any).file ?? null,
      });
    } catch {
      setAttachError(t("chat.error.pickFile"));
    }
  };

  // 23.12: фото — на весь экран внутри приложения, документ — во
  // встроенном браузере поверх приложения (lib/openDocument.ts).
  const [viewerUri, setViewerUri] = useState<string | null>(null);
  const showOfflineNote = () => {
    setAttachError(offlineFileText);
    setTimeout(
      () => setAttachError((cur) => (cur === offlineFileText ? "" : cur)),
      3000,
    );
  };
  const openPhoto = async (url?: string | null, path?: string | null) => {
    // Ссылка ещё не пришла — берём по нажатию.
    const ready = url || (path ? await getAttachmentUrl(path) : null);
    if (ready) setViewerUri(ready);
    else showOfflineNote();
  };
  const openAttachment = async (
    url?: string | null,
    path?: string | null,
    name?: string | null,
  ) => {
    // Переписка из памяти телефона: ссылки ещё нет — получаем по нажатию.
    const ready = url || (path ? await getAttachmentUrl(path) : null);
    if (ready) {
      openDocument(ready, name);
      return;
    }
    showOfflineNote();
  };

  // Нажали на вложение без сети — честно говорим, что оно откроется при
  // подключении (а не «удалено»).
  // ⚠️ Перевод пока здесь; карачаевский — от владельца, потом в словарь.
  const offlineFileText =
    lang === "en" ? "Available when online" : "Доступно при подключении";

  // Исходное сообщение до отметки «Очистить чат» в цитате не показываем.
  const quoteVisible = (p?: ReplyPreview | null) =>
    !!p &&
    (!clearedAtRef.current ||
      new Date(p.created_at).getTime() >
        new Date(clearedAtRef.current).getTime());

  // Плавность (24.12.2026): пузыри переписки пересобираются ТОЛЬКО когда
  // меняются сами сообщения — а не на каждую букву в поле ввода.
  const messageList = useMemo(
    () =>
      groupedMessages.length === 0 ? (
        <Reanimated.View style={[styles.emptyWrap, kb.centerStyle]}>
          <Text style={styles.emptyTitle}>{t("chats.noMessagesPreview")}</Text>
          <Text style={styles.emptySubtext}>{t("chat.empty.hint")}</Text>
          <Text style={[styles.emptySubtext, { marginTop: 10 }]}>
            {t("files.keepNote")}
          </Text>
        </Reanimated.View>
      ) : (
        groupedMessages.map((message, index) => (
          <Fragment key={message.id}>
          <View
            style={[
              styles.messageWrapper,
              message.mine
                ? styles.myMessageWrapper
                : styles.otherMessageWrapper,
              message.id === flashId && styles.messageFlash,
            ]}
            onLayout={(e) =>
              messageYRef.current.set(message.id, e.nativeEvent.layout.y)
            }
          >
            <Pressable
              style={[
                styles.messageBubble,
                message.mine ? styles.myMessage : styles.otherMessage,
              ]}
              delayLongPress={300}
              onLongPress={(e) =>
                openMessageMenu(message, message.mine, e.nativeEvent.pageY)
              }
            >
              <HoloEdge still={index < groupedMessages.length - 12} of={[
                styles.messageBubble,
                message.mine ? styles.myMessage : styles.otherMessage,
              ]} />
              {/* Цитата: на что отвечает это сообщение. */}
              {!message.is_deleted && !!message.reply_to && (
                <TouchableOpacity
                  style={[styles.quote, message.mine && styles.quoteMine]}
                  activeOpacity={0.7}
                  delayLongPress={300}
                  onPress={() => goToMessage(message.reply_to as string)}
                  onLongPress={(e) =>
                    openMessageMenu(message, message.mine, e.nativeEvent.pageY)
                  }
                >
                  {quoteVisible(message.replyPreview) ? (
                    <>
                      <Text
                        style={[
                          styles.quoteName,
                          message.mine && styles.myMessageText,
                        ]}
                        numberOfLines={1}
                      >
                        {replyAuthor(message.replyPreview!.sender_id)}
                      </Text>
                      <Text
                        style={[
                          styles.quoteText,
                          message.mine && styles.myMessageText,
                        ]}
                        numberOfLines={2}
                      >
                        {replySnippet(message.replyPreview!)}
                      </Text>
                    </>
                  ) : (
                    <Text
                      style={[
                        styles.quoteText,
                        message.mine && styles.myMessageText,
                      ]}
                    >
                      {lang === "en"
                        ? "Message unavailable"
                        : "Сообщение недоступно"}
                    </Text>
                  )}
                </TouchableOpacity>
              )}

              {message.is_deleted ? (
                <Text
                  style={[
                    styles.messageText,
                    message.mine && styles.myMessageText,
                    styles.deletedText,
                  ]}
                >
                  {t("chat.msg.deleted")}
                </Text>
              ) : message.attachment_type === "image" ? (
                // Фото: предпросмотр в пузырьке, нажатие — полный размер.
                // Одна и та же картинка и с памятью телефона, и с сервером
                // (см. components/ChatPhoto.tsx) — иначе фото мигало.
                message.attachmentUrl || message.attachment_path ? (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    delayLongPress={300}
                    onLongPress={(e) =>
                      openMessageMenu(
                        message,
                        message.mine,
                        e.nativeEvent.pageY,
                      )
                    }
                    onPress={() =>
                      openPhoto(message.attachmentUrl, message.attachment_path)
                    }
                  >
                    <ChatPhoto
                      liveUri={message.attachmentUrl}
                      memoryUri={
                        message.attachment_path
                          ? photoFallbackUri(message.attachment_path)
                          : null
                      }
                      cacheKey={photoKey(message.attachment_path)}
                      style={styles.imageAttachment}
                    />
                  </TouchableOpacity>
                ) : (
                  <Text
                    style={[
                      styles.messageText,
                      message.mine && styles.myMessageText,
                      styles.deletedText,
                    ]}
                  >
                    {t("chat.attach.photoGone")}
                  </Text>
                )
              ) : message.attachment_type === "file" ? (
                // Документ: строка с именем и размером, нажатие — скачать.
                <TouchableOpacity
                  style={styles.fileRow}
                  activeOpacity={0.8}
                  disabled={!message.attachmentUrl && !message.attachment_path}
                  delayLongPress={300}
                  onLongPress={(e) =>
                    openMessageMenu(
                      message,
                      message.mine,
                      e.nativeEvent.pageY,
                    )
                  }
                  onPress={() =>
                    openAttachment(
                      message.attachmentUrl,
                      message.attachment_path,
                      message.attachment_name,
                    )
                  }
                >
                  <View
                    style={[
                      styles.fileIcon,
                      message.mine && styles.fileIconMine,
                    ]}
                  >
                    <Ionicons
                      name="document-text-outline"
                      size={22}
                      color={message.mine ? C.onColor : C.title}
                    />
                  </View>
                  <View style={styles.fileInfo}>
                    <Text
                      style={[
                        styles.messageText,
                        message.mine && styles.myMessageText,
                        styles.fileName,
                      ]}
                      numberOfLines={2}
                    >
                      {message.attachment_name || t("chat.attach.file")}
                    </Text>
                    <Text
                      style={[
                        styles.fileMeta,
                        message.mine && styles.fileMetaMine,
                      ]}
                    >
                      {/* Файл есть — вес и «скачать» сразу, даже пока
                          ссылка ещё не пришла (иначе строка менялась на
                          глазах и пузырь прыгал). */}
                      {message.attachmentUrl || message.attachment_path
                        ? [
                            formatSize(message.attachment_size),
                            t("chat.attach.download"),
                          ]
                            .filter(Boolean)
                            .join(" · ")
                        : t("chat.attach.fileGone")}
                    </Text>
                  </View>
                </TouchableOpacity>
              ) : (
                <Text
                  style={[
                    styles.messageText,
                    message.mine && styles.myMessageText,
                  ]}
                >
                  {message.text}
                </Text>
              )}

              <Text
                style={[
                  styles.messageTime,
                  message.mine && styles.myMessageTime,
                ]}
              >
                {message.edited_at && !message.is_deleted
                  ? `${t("chat.msg.edited")} · `
                  : ""}
                {formatTime(message.created_at)}
              </Text>
            </Pressable>
          </View>
          {message.id === lastOwnMessageId && (
            <Text style={styles.seenLabel}>
              {message.id === seenMessageId ? t("chat.seen") : " "}
            </Text>
          )}
          </Fragment>
        ))
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [groupedMessages, lang, seenMessageId, lastOwnMessageId, flashId, headerName],
  );

  if (!fontsLoaded) {
    return <View style={styles.emptyBg} />;
  }

  if (loading) {
    return (
      <View style={styles.loader}>
        <StatusBar style={barStyle} />
        <ActivityIndicator size="large" color={C.accent} />
      </View>
    );
  }

  if (screenError) {
    return (
      <View style={styles.errorContainer}>
        <StatusBar style={barStyle} />
        <Text style={styles.errorTitle}>{t("chat.error.open")}</Text>
        <Text style={styles.errorText}>{screenError}</Text>

        {Platform.OS === "web" && (
          <TouchableOpacity
            style={styles.errorButton}
            onPress={() => router.back()}
            activeOpacity={0.85}
          >
            <Text style={styles.errorButtonText}>{t("common.back")}</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  const canWrite = !blocked && !otherUnavailable;

  return (
    <View style={styles.container}>
      <StatusBar style={barStyle} />

      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        {Platform.OS === "web" && (
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            activeOpacity={0.8}
          >
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
        )}

        {otherProfile?.avatar_path ? (
          <CachedImage
            source={{ uri: otherProfile.avatar_path }}
            style={styles.headerAvatarImage}
          />
        ) : (
          <View
            style={[
              styles.headerAvatar,
              otherUnavailable && styles.headerAvatarMuted,
            ]}
          >
            <Text style={styles.headerAvatarText}>
              {headerName[0]?.toUpperCase() || "?"}
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={styles.headerInfo}
          activeOpacity={0.7}
          disabled={otherUnavailable}
          onPress={() =>
            router.push({
              pathname: "/user-profile",
              params: { id: otherUserId, name: headerName },
            })
          }
        >
          <Text style={styles.headerName} numberOfLines={1}>
            {headerName}
          </Text>
          <Text style={styles.headerStatus}>
            {otherUnavailable
              ? t("chat.status.unavailable")
              : lastSeenLabel || t("chat.status.private")}
          </Text>
        </TouchableOpacity>

        {isDemoDialog ? (
          <View style={styles.menuButton} />
        ) : (
          <TouchableOpacity
            style={styles.menuButton}
            activeOpacity={0.7}
            onPress={() => setMenuOpen((v) => !v)}
          >
            <Text style={styles.menuButtonText}>⋮</Text>
          </TouchableOpacity>
        )}
      </View>

      {menuOpen && (
        <>
          <TouchableOpacity
            style={styles.menuOverlay}
            activeOpacity={1}
            onPress={() => {
              setMenuOpen(false);
              setClearArmed(false);
            }}
          />
          <View style={styles.menuCard}>
            <HoloEdge of={styles.menuCard} />
            {/* У недоступного собеседника профиля и жалобы нет —
                остаётся только очистка (убрать диалог из списка). */}
            {!otherUnavailable && (
              <>
                <TouchableOpacity
                  style={styles.menuItem}
                  activeOpacity={0.7}
                  onPress={() => {
                    setMenuOpen(false);
                    router.push({
                      pathname: "/user-profile",
                      params: { id: otherUserId, name: headerName },
                    });
                  }}
                >
                  <Text style={styles.menuItemText}>
                    {t("chat.menu.openProfile")}
                  </Text>
                </TouchableOpacity>

                <View style={styles.menuDivider} />

                <TouchableOpacity
                  style={styles.menuItem}
                  activeOpacity={0.7}
                  onPress={() => {
                    setMenuOpen(false);
                    router.push({
                      pathname: "/report-user",
                      params: {
                        id: otherUserId,
                        userId: otherUserId,
                        name: headerName,
                      },
                    });
                  }}
                >
                  <Text style={[styles.menuItemText, styles.menuItemDanger]}>
                    {t("profile.report")}
                  </Text>
                </TouchableOpacity>

                <View style={styles.menuDivider} />
              </>
            )}

            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => {
                if (clearArmed) {
                  handleClearChat();
                } else {
                  setClearArmed(true);
                }
              }}
            >
              <Text style={[styles.menuItemText, styles.menuItemDanger]}>
                {clearArmed
                  ? t("chat.menu.clearConfirm")
                  : t("chat.menu.clear")}
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* Всё под шапкой. Размер не меняется: капсула поднимается сдвигом,
          лента прокручивается (см. lib/useSmoothKeyboard.ts). */}
      <View
        style={styles.keyboardBody}
        onLayout={kb.onBodyLayout}
      >
        <View style={styles.keyboardBody}>
          <View style={styles.messagesArea}>
            {/* Фоновая фактура ленты: двуглавый Эльбрус + текмет, тонкая
            линия фирменной зелени. Узор неподвижен — сообщения
            проезжают по нему, как по бумаге. */}
            {/* 25.12.2026: узор постоянного размера (весь экран) —
                раньше он перерисовывался на каждом кадре, пока
                клавиатура меняла высоту ленты. Лишнее обрезает рамка. */}
            <Svg
              pointerEvents="none"
              style={[styles.patternLayer, { width: winW, height: winH }]}
              width={winW}
              height={winH}
            >
              <Defs>
                <Pattern
                  id="mingiChatPattern"
                  width="90"
                  height="64"
                  patternUnits="userSpaceOnUse"
                >
                  {/* Вариант А — горная цепь: ряды двуглавых вершин со
                  сдвигом в шахматном порядке (выбор владельца) */}
                  <Path
                    d="M0 40 L14 22 L23 31 L34 18 L48 40 L90 40"
                    stroke={C.chatPattern}
                    strokeOpacity="0.11"
                    strokeWidth="1.1"
                    fill="none"
                  />
                  <Path
                    d="M-45 72 L-31 54 L-22 63 L-11 50 L3 72 L45 72 M45 72 L59 54 L68 63 L79 50 L93 72 L135 72"
                    stroke={C.chatPattern}
                    strokeOpacity="0.11"
                    strokeWidth="1.1"
                    fill="none"
                  />
                </Pattern>
              </Defs>
              <Rect
                x="0"
                y="0"
                width="100%"
                height="100%"
                fill="url(#mingiChatPattern)"
              />
            </Svg>

            <Reanimated.ScrollView
              ref={scrollViewRef}
              style={listReady ? undefined : styles.listHidden}
              contentContainerStyle={styles.messagesScroll}
              showsVerticalScrollIndicator={false}
              scrollEventThrottle={16}
              keyboardShouldPersistTaps="handled"
              onLayout={(e) => {
                kb.setViewport(e.nativeEvent.layout.height);
                // Окно ленты изменилось (поворот экрана, окно браузера) —
                // если были внизу, остаёмся внизу. Клавиатура размер ленты
                // не меняет.
                if (nearBottomRef.current && !kb.movingRef.current) {
                  scrollViewRef.current?.scrollToEnd({ animated: false });
                }
              }}
              onScroll={(e) => {
                const y = e.nativeEvent.contentOffset.y;
                if (!kb.onScrollTo(y)) return; // клавиатура ещё едет
                // Доехали до верха — тихо просим более раннюю страницу.
                // 25.12.2026: только когда лента уже встала на место.
                // Раньше событие прокрутки в самый момент открытия
                // (лента ещё наверху) подгружало старую страницу, и
                // «якорь» оставлял человека в начале переписки.
                if (y < 60 && Date.now() >= settleUntilRef.current) {
                  loadOlderMessages();
                }
              }}
            >
              {/* Сама переписка. Высоту меряем здесь, БЕЗ запаса под
                  клавиатуру — иначе появление запаса сбивало бы «якорь». */}
              <View
                style={[
                  styles.messagesContainer,
                  messages.length === 0 && styles.messagesContainerEmpty,
                  // Полоска с цитатой над полем не закрывает последнее.
                  (!!replyTo || !!editing) && styles.messagesContainerReply,
                ]}
                onLayout={(e) => {
                  const h = e.nativeEvent.layout.height;
                  const pending = pendingRestoreRef.current;
                  if (pending) {
                    // Вклеили старую страницу сверху: возвращаем ленту на
                    // прежнее место (насколько выросла высота — настолько
                    // и сдвигаем), без анимации — глазу незаметно.
                    pendingRestoreRef.current = null;
                    scrollViewRef.current?.scrollTo({
                      y: h - pending.prevHeight + pending.prevOffset,
                      animated: false,
                    });
                  } else if (Date.now() < settleUntilRef.current) {
                    // Лента встаёт на место — держим её внизу без анимации.
                    scrollViewRef.current?.scrollToEnd({ animated: false });
                  }
                  kb.setContent(h, messages.length === 0);
                }}
              >
              {loadingOlder && (
                <View style={styles.olderLoader}>
                  <ActivityIndicator size="small" color={C.accent} />
                </View>
              )}

              {messageList}
              </View>

              {/* Запас под клавиатуру (в пустом чате не нужен). */}
              {messages.length > 0 && <Reanimated.View style={kb.spacerStyle} />}
            </Reanimated.ScrollView>
          </View>

          {canWrite && (
            <Reanimated.View
              pointerEvents="box-none"
              style={[styles.inputDock, kb.dockStyle]}
            >
              {/* Продолжение дымки вниз: когда клавиатура уходит быстрее
                  капсулы, между ними не мелькают сообщения. */}
              {Platform.OS !== "web" && (
                <View pointerEvents="none" style={styles.dockUnderlay} />
              )}
              {/* Дымка под капсулой: белый снизу → прозрачный сверху
              (образец MingiTabBar, Веха 36; свой id градиента).
              24.12.2026: дымка на ВСЮ ширину экрана — раньше она
              считала ширину без боковых отступов капсулы и справа
              оставалась полоса, где пузыри «обрывались»; и тает плавно,
              по многим ступеням. */}
              {/* 25.12.2026: высота дымки ПОСТОЯННАЯ. Раньше она тянулась
              на всё поле и, когда над ним открывалось меню скрепки,
              поднималась белёсым пятном поверх сообщений. */}
              <View
                pointerEvents="none"
                style={[styles.inputFade, { height: ui(100) + insets.bottom }]}
              >
                <Svg width="100%" height="100%" preserveAspectRatio="none">
                  <Defs>
                    <LinearGradient
                      id="mingiChatInputFade"
                      x1="0"
                      y1="1"
                      x2="0"
                      y2="0"
                    >
                      <Stop offset="0" stopColor={C.chatBg} stopOpacity="1" />
                      <Stop
                        offset="0.3"
                        stopColor={C.chatBg}
                        stopOpacity="0.97"
                      />
                      <Stop
                        offset="0.45"
                        stopColor={C.chatBg}
                        stopOpacity="0.88"
                      />
                      <Stop
                        offset="0.58"
                        stopColor={C.chatBg}
                        stopOpacity="0.72"
                      />
                      <Stop
                        offset="0.7"
                        stopColor={C.chatBg}
                        stopOpacity="0.52"
                      />
                      <Stop
                        offset="0.8"
                        stopColor={C.chatBg}
                        stopOpacity="0.32"
                      />
                      <Stop
                        offset="0.89"
                        stopColor={C.chatBg}
                        stopOpacity="0.15"
                      />
                      <Stop
                        offset="0.96"
                        stopColor={C.chatBg}
                        stopOpacity="0.04"
                      />
                      <Stop offset="1" stopColor={C.chatBg} stopOpacity="0" />
                    </LinearGradient>
                  </Defs>
                  <Rect
                    x="0"
                    y="0"
                    width="100%"
                    height="100%"
                    fill="url(#mingiChatInputFade)"
                  />
                </Svg>
              </View>

              {/* Ошибка отправки вложения — плашкой над капсулой. */}
              {attachError ? (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setAttachError("")}
                >
                  <Text style={styles.attachErrorText}>{attachError}</Text>
                </TouchableOpacity>
              ) : null}

              {/* Меню скрепки: Фото / Документ. */}
              {attachMenuOpen && (
                <View style={styles.attachMenuCard}>
                  <HoloEdge of={styles.attachMenuCard} />
                  <TouchableOpacity
                    style={styles.attachMenuItem}
                    activeOpacity={0.7}
                    onPress={handlePickImage}
                  >
                    <Ionicons name="image-outline" size={20} color={C.title} />
                    <Text style={styles.attachMenuItemText}>
                      {t("chat.attach.photo")}
                    </Text>
                  </TouchableOpacity>

                  <View style={styles.menuDivider} />

                  <TouchableOpacity
                    style={styles.attachMenuItem}
                    activeOpacity={0.7}
                    onPress={handlePickDocument}
                  >
                    <Ionicons
                      name="document-text-outline"
                      size={20}
                      color={C.title}
                    />
                    <Text style={styles.attachMenuItemText}>
                      {t("chat.attach.doc")}
                    </Text>
                  </TouchableOpacity>

                  <View style={styles.menuDivider} />
                  <Text style={styles.attachMenuNote}>
                    {t("files.keepNote")}
                  </Text>
                </View>
              )}

              {/* На что отвечаем: цитата над полем, крестик — передумал. */}
              {replyTo && (
                <View style={styles.replyBar}>
                  <HoloEdge of={styles.replyBar} />
                  <Ionicons
                    name="return-down-forward-outline"
                    size={18}
                    color={C.accent}
                  />
                  <View style={styles.replyBarInfo}>
                    <Text style={styles.quoteName} numberOfLines={1}>
                      {replyAuthor(replyTo.sender_id)}
                    </Text>
                    <Text style={styles.quoteText} numberOfLines={1}>
                      {replySnippet(replyTo)}
                    </Text>
                  </View>
                  <TouchableOpacity
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    onPress={() => setReplyTo(null)}
                  >
                    <Ionicons name="close" size={20} color={C.textFaint} />
                  </TouchableOpacity>
                </View>
              )}

              {/* Правим сообщение: крестик — оставить как было. */}
              {editing && (
                <View style={styles.replyBar}>
                  <HoloEdge of={styles.replyBar} />
                  <Ionicons name="pencil-outline" size={18} color={C.accent} />
                  <View style={styles.replyBarInfo}>
                    <Text style={styles.quoteName} numberOfLines={1}>
                      {t("chat.edit.title")}
                    </Text>
                    <Text style={styles.quoteText} numberOfLines={1}>
                      {editing.text}
                    </Text>
                  </View>
                  <TouchableOpacity
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    onPress={stopEdit}
                  >
                    <Ionicons name="close" size={20} color={C.textFaint} />
                  </TouchableOpacity>
                </View>
              )}

              <View style={styles.inputCapsule}>
                <HoloEdge of={styles.inputCapsule} />
                {/* Скрепка. Пока файл летит на сервер — крутилка. */}
                <TouchableOpacity
                  style={styles.attachButton}
                  activeOpacity={0.7}
                  disabled={uploading || sending || !!editing}
                  onPress={() =>
                    isDemoDialog
                      ? setAttachError(demoOffText)
                      : setAttachMenuOpen((v) => !v)
                  }
                >
                  {uploading ? (
                    <ActivityIndicator size="small" color={C.accent} />
                  ) : (
                    <Ionicons name="attach" size={24} color={C.textSoft} />
                  )}
                </TouchableOpacity>

                <TextInput
                  ref={textInputRef}
                  placeholder={t("chat.inputPh")}
                  placeholderTextColor={C.placeholder}
                  style={styles.input}
                  {...oneRow}
                  value={input}
                  onChangeText={setInput}
                  multiline
                  // Поле НЕ блокируем на время отправки (24.12.2026): на
                  // Android поле, ставшее недоступным, теряет фокус — и
                  // клавиатура пряталась после каждого сообщения. Повторную
                  // отправку и так не пускает проверка в handleSend.
                  onKeyPress={(e: any) => {
                    // На сайте Enter по-прежнему отправляет,
                    // Shift+Enter — новая строка. На телефоне Enter —
                    // перенос, отправка — кнопкой.
                    if (
                      Platform.OS === "web" &&
                      e.nativeEvent.key === "Enter" &&
                      !e.nativeEvent.shiftKey
                    ) {
                      e.preventDefault?.();
                      handleSend();
                    }
                  }}
                />

                <TouchableOpacity
                  style={[
                    styles.sendButton,
                    (sending || uploading) && styles.sendButtonDisabled,
                  ]}
                  onPress={handleSend}
                  disabled={sending || uploading}
                  activeOpacity={0.85}
                >
                  <Text style={styles.sendButtonText}>
                    {sending ? "…" : editing ? "✓" : "→"}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Запас под системную полоску; при открытой клавиатуре он
                  прячется за ней. */}
              <View style={{ height: insets.bottom }} />
            </Reanimated.View>
          )}
        </View>
      </View>

      {/* Меню сообщения (долгое нажатие). */}
      {messageMenu &&
        (canWrite ||
          messageMenu.mine ||
          !messageMenu.message.attachment_type) && (
        <>
          <TouchableOpacity
            style={styles.menuOverlay}
            activeOpacity={1}
            onPress={() => setMessageMenu(null)}
          />
          <View
            style={[
              styles.messageMenu,
              messageMenu.mine ? { right: 14 } : { left: 14 },
              {
                top: Math.min(
                  Math.max(
                    messageMenu.pageY -
                      (messageMenu.mine
                        ? canEdit(messageMenu.message, true)
                          ? 214
                          : 168
                        : 122),
                    insets.top + 64,
                  ),
                  winH - 290,
                ),
              },
            ]}
          >
            <HoloEdge of={[
              styles.messageMenu,
              messageMenu.mine ? { right: 14 } : { left: 14 },
              {
                top: Math.min(
                  Math.max(
                    messageMenu.pageY -
                      (messageMenu.mine
                        ? canEdit(messageMenu.message, true)
                          ? 214
                          : 168
                        : 122),
                    insets.top + 64,
                  ),
                  winH - 290,
                ),
              },
            ]} />
            {canWrite && (
              <TouchableOpacity
                style={styles.messageMenuItem}
                activeOpacity={0.7}
                onPress={() => startReply(messageMenu.message)}
              >
                <Ionicons name="arrow-undo-outline" size={19} color={C.title} />
                <Text style={styles.menuItemText}>{t("post.reply")}</Text>
              </TouchableOpacity>
            )}
            {!messageMenu.message.attachment_type && (
              <>
                {canWrite && <View style={styles.menuDivider} />}
                <TouchableOpacity
                  style={styles.messageMenuItem}
                  activeOpacity={0.7}
                  onPress={() => {
                    copyText(messageMenu.message.text);
                    setMessageMenu(null);
                  }}
                >
                  <Ionicons name="copy-outline" size={19} color={C.title} />
                  <Text style={styles.menuItemText}>{t("inv.copy")}</Text>
                </TouchableOpacity>
              </>
            )}
            {canEdit(messageMenu.message, messageMenu.mine) && (
              <>
                <View style={styles.menuDivider} />
                <TouchableOpacity
                  style={styles.messageMenuItem}
                  activeOpacity={0.7}
                  onPress={() => startEdit(messageMenu.message)}
                >
                  <Ionicons name="pencil-outline" size={19} color={C.title} />
                  <Text style={styles.menuItemText}>{t("chat.msg.edit")}</Text>
                </TouchableOpacity>
              </>
            )}
            {messageMenu.mine &&
              (canWrite || !messageMenu.message.attachment_type) && (
                <View style={styles.menuDivider} />
              )}
            {messageMenu.mine && (
              <TouchableOpacity
                style={styles.messageMenuItem}
                activeOpacity={0.7}
                onPress={() =>
                  deleteArmed
                    ? handleDeleteMessage(messageMenu.message)
                    : setDeleteArmed(true)
                }
              >
                <Ionicons name="trash-outline" size={19} color={C.dangerText} />
                <Text style={[styles.menuItemText, styles.menuItemDanger]}>
                  {deleteArmed
                    ? t("post.deleteCommentConfirm")
                    : t("post.deleteComment")}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </>
      )}

      <PhotoFullscreen uri={viewerUri} onClose={() => setViewerUri(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  emptyBg: {
    flex: 1,
    backgroundColor: C.screen,
  },

  container: {
    flex: 1,
    backgroundColor: C.screen,
  },

  loader: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: C.screen,
  },

  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: C.screen,
    paddingHorizontal: 28,
  },

  errorTitle: {
    fontFamily: "Philosopher_700Bold",
    fontSize: 22,
    color: C.title,
    marginBottom: 10,
    textAlign: "center",
  },

  errorText: {
    fontSize: 14.5,
    color: C.textMuted,
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 20,
  },

  errorButton: {
    backgroundColor: C.accentFill,
    paddingHorizontal: 26,
    paddingVertical: 13,
    borderRadius: 18,
    shadowColor: C.shadowAccent,
    shadowOpacity: 0.45,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },

  errorButtonText: {
    color: C.onColor,
    fontSize: 15,
    fontWeight: "600",
  },

  header: {
    paddingBottom: 12,
    paddingHorizontal: 16,
    backgroundColor: C.header,
    borderBottomWidth: 0.75,
    borderBottomColor: C.line28,
    flexDirection: "row",
    alignItems: "center",
  },

  backButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },

  backButtonText: {
    fontSize: 22,
    color: C.title,
    fontWeight: "600",
  },

  headerAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: C.accentFill,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },

  headerAvatarMuted: {
    backgroundColor: C.avatarOff,
  },

  headerAvatarImage: {
    width: 42,
    height: 42,
    borderRadius: 21,
    marginRight: 10,
    backgroundColor: C.imageStub,
  },

  headerAvatarText: {
    color: C.onColor,
    fontWeight: "700",
    fontSize: 18,
  },

  headerInfo: {
    flex: 1,
    minWidth: 0,
  },

  // Имя — обычным шрифтом, как в списке чатов (Веха 66; окно диалога
  // доведено в Вехе 67, решение владельца 10.09).
  headerName: {
    fontSize: 16.5,
    fontWeight: "600",
    color: C.title,
  },

  headerStatus: {
    fontSize: 12,
    color: C.textHint,
    marginTop: 2,
  },

  menuButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 6,
  },

  menuButtonText: {
    fontSize: 22,
    color: C.title,
    fontWeight: "600",
  },

  menuOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 20,
  },

  menuCard: {
    position: "absolute",
    top: 96,
    right: 14,
    zIndex: 21,
    backgroundColor: C.menu,
    borderRadius: 14,
    borderWidth: 0.75,
    borderColor: C.line28,
    paddingVertical: 4,
    minWidth: 200,
    shadowColor: C.shadowDeep,
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },

  menuItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },

  menuItemText: {
    fontSize: 14.5,
    color: C.text,
    fontWeight: "600",
  },

  menuItemDanger: {
    color: C.dangerText,
  },

  menuDivider: {
    height: 0.75,
    backgroundColor: C.line18,
    marginHorizontal: 12,
  },

  messagesArea: {
    flex: 1,
    backgroundColor: C.chatBg,
    // Узор постоянного размера — лишнее обрезаем.
    overflow: "hidden",
  },

  patternLayer: {
    position: "absolute",
    top: 0,
    left: 0,
  },

  messagesContainer: {
    padding: 14,
    // Запас снизу под парящую капсулу ввода (образец Вехи 36).
    paddingBottom: 110,
  },

  // Пустой чат: приветствие по центру всей ленты.
  messagesContainerEmpty: {
    flexGrow: 1,
  },

  messagesScroll: {
    flexGrow: 1,
  },

  // Маленькая крутилка сверху при догрузке ранней истории.
  olderLoader: {
    paddingVertical: 10,
    alignItems: "center",
  },

  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
    paddingHorizontal: 24,
  },

  emptyTitle: {
    fontFamily: "Philosopher_700Bold",
    fontSize: 20,
    color: C.title,
    marginBottom: 8,
    textAlign: "center",
  },

  emptySubtext: {
    fontSize: 14,
    color: C.textMuted,
    textAlign: "center",
    lineHeight: 20,
  },

  messageWrapper: {
    marginBottom: 10,
    flexDirection: "row",
  },

  myMessageWrapper: {
    justifyContent: "flex-end",
  },

  otherMessageWrapper: {
    justifyContent: "flex-start",
  },

  // Нажали на цитату — исходное сообщение на миг подсвечено.
  messageFlash: {
    backgroundColor: C.accentTint22,
    borderRadius: 16,
  },

  // Цитата внутри пузыря.
  quote: {
    borderLeftWidth: 3,
    borderLeftColor: C.accentSolid,
    borderRadius: 8,
    backgroundColor: C.accentTint12,
    paddingVertical: 5,
    paddingHorizontal: 9,
    marginBottom: 6,
  },

  quoteMine: {
    borderLeftColor: C.onColor,
    backgroundColor: C.onAccentTint20,
  },

  quoteName: {
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: "600",
    color: C.title,
  },

  quoteText: {
    fontSize: 13,
    lineHeight: 18,
    color: C.textSoft,
  },

  // Цитата над полем ввода.
  replyBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 50,
    marginBottom: 8,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: C.panel,
    borderWidth: 0.75,
    borderColor: C.line35,
  },

  replyBarInfo: {
    flex: 1,
    minWidth: 0,
  },

  messagesContainerReply: {
    paddingBottom: 110 + 58,
  },

  messageMenu: {
    position: "absolute",
    minWidth: 190,
    zIndex: 21,
    backgroundColor: C.menu,
    borderRadius: 14,
    borderWidth: 0.75,
    borderColor: C.line28,
    paddingVertical: 2,
    shadowColor: C.shadowDeep,
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },

  messageMenuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },

  // «Прочитано» под последним своим сообщением.
  seenLabel: {
    alignSelf: "flex-end",
    marginTop: -6,
    marginBottom: 10,
    marginRight: 6,
    fontSize: 11.5,
    color: C.chatSeenText,
  },

  messageBubble: {
    maxWidth: "78%",
    paddingTop: 10,
    paddingBottom: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
  },

  myMessage: {
    backgroundColor: C.bubbleMine,
    borderBottomRightRadius: 6,
  },

  otherMessage: {
    backgroundColor: C.bubbleTheirs,
    borderWidth: 0.75,
    borderColor: C.line28,
    borderBottomLeftRadius: 6,
  },

  messageText: {
    color: C.text,
    fontSize: 15,
    lineHeight: 20,
  },

  myMessageText: {
    color: C.onColor,
  },

  deletedText: {
    fontStyle: "italic",
    opacity: 0.7,
  },

  messageTime: {
    fontSize: 11,
    color: C.textHint,
    marginTop: 6,
    alignSelf: "flex-end",
  },

  myMessageTime: {
    color: C.onColorSoft,
  },

  // Фото в пузырьке: скруглённый предпросмотр, нажатие — полный размер.
  listHidden: {
    opacity: 0,
  },

  imageAttachment: {
    width: 220,
    height: 220,
    borderRadius: 12,
    backgroundColor: C.imageStub,
  },

  // Документ в пузырьке: иконка + имя + размер.
  fileRow: {
    flexDirection: "row",
    alignItems: "center",
    minWidth: 180,
  },

  fileIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.accentTint18,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },

  fileIconMine: {
    backgroundColor: C.onAccentTint25,
  },

  fileInfo: {
    flex: 1,
    minWidth: 0,
  },

  fileName: {
    fontWeight: "600",
  },

  fileMeta: {
    fontSize: 12,
    color: C.textHint,
    marginTop: 2,
  },

  fileMetaMine: {
    color: C.onColorSoft,
  },

  // Ошибка отправки вложения над капсулой (нажатие — скрыть).
  attachErrorText: {
    alignSelf: "center",
    marginBottom: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: C.panel,
    borderWidth: 0.75,
    borderColor: C.dangerLine45,
    color: C.dangerText,
    fontSize: 13,
    overflow: "hidden",
  },

  // Меню скрепки над капсулой.
  attachMenuCard: {
    alignSelf: "flex-start",
    marginLeft: 4,
    marginBottom: 8,
    backgroundColor: C.menu,
    borderRadius: 14,
    borderWidth: 0.75,
    borderColor: C.line28,
    paddingVertical: 4,
    minWidth: 170,
    shadowColor: C.shadowDeep,
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },

  attachMenuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
  },

  attachMenuNote: {
    maxWidth: 210,
    fontSize: 12,
    lineHeight: 16,
    color: C.textMuted,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },

  attachMenuItemText: {
    fontSize: 14.5,
    color: C.text,
    fontWeight: "600",
    marginLeft: 10,
  },

  // Скрепка в капсуле.
  attachButton: {
    width: 40,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  // Парящая капсула ввода ПОВЕРХ ленты (образец панели вкладок, Веха 36):
  // плотный белый, зелёный абрис, тень; лента проезжает под ней и тает.
  inputDock: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 26,
    paddingHorizontal: 16,
    // Отступ от края клавиатуры / низа экрана; запас под системную
    // полоску добавляет прокладка под капсулой.
    paddingBottom: 14,
  },

  dockUnderlay: {
    position: "absolute",
    left: 0,
    right: 0,
    top: "100%",
    height: 600,
    backgroundColor: C.chatBg,
  },

  // Дымка под капсулой: строго на всю ширину экрана (без отступов).
  inputFade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },

  // Всё под шапкой: лента + капсула (Веха 69).
  keyboardBody: {
    flex: 1,
  },

  inputCapsule: {
    flexDirection: "row",
    // Поле растёт вверх — скрепка и кнопка остаются внизу.
    alignItems: "flex-end",
    backgroundColor: C.panel,
    borderRadius: 30,
    borderWidth: 0.75,
    borderColor: C.line35,
    paddingVertical: 7,
    paddingLeft: 8,
    paddingRight: 7,
    shadowColor: C.shadowDeep,
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },

  // Поле растёт вместе с текстом до 4 строк, дальше текст крутится
  // внутри поля (как в Instagram). 4 строки × 20 + отступы 22 = 102.
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 102,
    backgroundColor: "transparent",
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingTop: 11,
    paddingBottom: 11,
    fontSize: 15,
    lineHeight: 20,
    color: C.text,
    textAlignVertical: "center",
  },

  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: C.accentFill,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 10,
    shadowColor: C.shadowAccent,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  },

  sendButtonDisabled: {
    opacity: 0.6,
  },

  sendButtonText: {
    color: C.onColor,
    fontSize: 20,
    fontWeight: "700",
  },
});
