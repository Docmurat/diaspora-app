import {
  Philosopher_400Regular,
  Philosopher_700Bold,
  useFonts,
} from "@expo-google-fonts/philosopher";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { errorText } from "../../services/errorService";
import TopBar from "../../components/TopBar";
import { Glass, Tekmet } from "../../components/mingi";
import { readChatsCache, saveChatsCache } from "../../lib/chatCache";
import { amIDemo, getDemoChats } from "../../lib/demoData";
import { useOnline } from "../../lib/offline";
import { ChatListItem, getMyChats } from "../../services/chatService";
import { subscribeToChanges } from "../../services/liveService";

import { dateLocale, t, useLanguage } from "../../services/i18nService";
import { usePullRefresh } from "../../lib/usePullRefresh";
import CachedImage from "../../components/CachedImage";
import { C, barStyle } from "../../lib/theme";
import { HoloEdge } from "../../components/Shimmer";

function formatChatTime(dateString?: string | null) {
  if (!dateString) return "";

  const date = new Date(dateString);
  const now = new Date();

  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (isToday) {
    return date.toLocaleTimeString(dateLocale(), {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);

  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();

  if (isYesterday) {
    return t("chats.yesterday");
  }

  return date.toLocaleDateString(dateLocale(), {
    day: "2-digit",
    month: "2-digit",
  });
}

function getFullName(chat: ChatListItem) {
  const firstName = chat.otherUser?.first_name?.trim() || "";
  const lastName = chat.otherUser?.last_name?.trim() || "";
  const fullName = `${firstName} ${lastName}`.trim();

  // Анкета скрыта правилами базы (вычищен чистильщиком или отключён
  // администрацией) — переписка остаётся, собеседник обезличен.
  return fullName || t("chats.deletedMember");
}

function getAvatarLetter(chat: ChatListItem) {
  const fullName = getFullName(chat);
  return fullName[0]?.toUpperCase() || "?";
}

export default function ChatsScreen() {
  const lang = useLanguage(); // перерисовка при смене языка
  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });

  const [chats, setChats] = useState<ChatListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [screenError, setScreenError] = useState("");
  const loadedOnceRef = useRef(false);
  // Веха 70: список показан из памяти телефона (сервер ещё не ответил
  // или сети нет). Тогда ошибка сети НЕ закрывает список заглушкой.
  const shownFromCacheRef = useRef(false);
  const isOnline = useOnline();

  const loadChats = async () => {
    // Демо-аккаунт: придуманная переписка вместо настоящей (lib/demoData).
    if (await amIDemo()) {
      setChats(getDemoChats());
      setScreenError("");
      loadedOnceRef.current = true;
      setLoading(false);
      return;
    }

    try {
      // Полноэкранная крутилка — только при САМОМ ПЕРВОМ открытии.
      // При возвратах с диалога список уже на экране — обновляем тихо,
      // без занавеса (образец Вехи 42): ощущение мгновенного возврата.
      // Веха 70: при первом открытии сперва — список из памяти
      // телефона (мгновенно, и без сети тоже), потом — свежий с сервера.
      if (!loadedOnceRef.current && !shownFromCacheRef.current) {
        const cached = await readChatsCache();
        if (cached && cached.length > 0) {
          setChats(cached);
          shownFromCacheRef.current = true;
          setLoading(false);
        } else {
          setLoading(true);
        }
      }
      setScreenError("");

      const data = await getMyChats();
      setChats(data);
      loadedOnceRef.current = true;
      saveChatsCache(data);
    } catch (e) {
      // Список уже на экране (с сервера или из памяти) — оставляем его,
      // о сети скажет плашка «Нет соединения».
      if (loadedOnceRef.current || shownFromCacheRef.current) return;

      const message = errorText(e, t("chats.loadError"));
      setScreenError(message);
      setChats([]);
    } finally {
      setLoading(false);
    }
  };

  // Потяни вниз — обнови список чатов (23.12).
  const pullRefresh = usePullRefresh(loadChats);

  // Сеть вернулась — тихо освежаем список.
  useEffect(() => {
    if (isOnline && (loadedOnceRef.current || shownFromCacheRef.current)) {
      reloadChatsQuiet();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  // Тихая перезагрузка для живого обновления (образец Вехи 42):
  // без крутилки, при ошибке сети текущий список не сбрасывается.
  const reloadChatsQuiet = async () => {
    if (await amIDemo()) return;
    try {
      const data = await getMyChats();
      setChats(data);
      loadedOnceRef.current = true;
      saveChatsCache(data);
    } catch {
      // живое обновление само повторит при следующем событии
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadChats();
    }, []),
  );

  // Живой список: новое сообщение возвращает очищенный диалог, двигает
  // порядок, обновляет превью и метки непрочитанного — само, без F5.
  useEffect(() => {
    const unsubscribe = subscribeToChanges(
      "chats-list",
      [{ table: "messages" }],
      () => {
        if (loadedOnceRef.current) reloadChatsQuiet();
      },
    );
    return unsubscribe;
  }, []);

  const preparedChats = useMemo(() => {
    return chats.map((chat) => {
      const fullName = getFullName(chat);

      return {
        ...chat,
        fullName,
        avatarLetter: getAvatarLetter(chat),
        timeLabel: formatChatTime(
          chat.lastMessageAt || chat.updatedAt || chat.createdAt,
        ),
        previewText:
          // «Сообщение удалено» пишет база по-русски — показываем на
          // языке приложения.
          chat.lastMessageText?.trim() === "Сообщение удалено"
            ? t("chat.msg.deleted")
            : chat.lastMessageText?.trim() || t("chats.noMessagesPreview"),
      };
    });
  }, [chats, lang]);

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

  return (
    <View style={styles.screen}>
      <StatusBar style={barStyle} />
      <TopBar />

      <View style={styles.header}>
        <Text style={styles.title}>{t("chats.title")}</Text>
        <Text style={styles.subtitle}>{t("common.brandCaps")}</Text>
        <Tekmet style={styles.tekmet} />
      </View>

      {screenError ? (
        <View style={styles.centerState}>
          <Text style={styles.stateTitle}>{t("chats.loadError")}</Text>
          <Text style={styles.stateText}>{screenError}</Text>

          <TouchableOpacity
            style={styles.primaryShadow}
            onPress={loadChats}
            activeOpacity={0.85}
          >
            <Glass
              radius={18}
              tintColor={C.accentFill}
              borderColor={C.glassEdge}
            >
              <View style={styles.buttonInner}>
                <Text style={styles.primaryButtonText}>{t("chats.retry")}</Text>
              </View>
            </Glass>
          </TouchableOpacity>
        </View>
      ) : preparedChats.length === 0 ? (
        <View style={styles.centerState}>
          <Text style={styles.stateTitle}>{t("chats.empty.title")}</Text>
          <Text style={styles.stateText}>{t("chats.empty.text")}</Text>
        </View>
      ) : (
        // Ленивый список (24.12.2026): рисуются только видимые чаты и
        // немного вокруг — при сотнях переписок листается так же гладко.
        <FlatList
          data={preparedChats}
          keyExtractor={(chat) => chat.chatId}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={pullRefresh}
          initialNumToRender={12}
          maxToRenderPerBatch={10}
          windowSize={9}
          renderItem={({ item: chat }) => (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() =>
                router.push({
                  pathname: "/chat",
                  params: {
                    userId: chat.otherUser?.id || "",
                    name: chat.fullName,
                  },
                })
              }
            >
              <View
                style={[
                  styles.chatCard,
                  chat.unreadCount > 0 && styles.chatCardUnread,
                ]}
              >
                <HoloEdge of={[
                  styles.chatCard,
                  chat.unreadCount > 0 && styles.chatCardUnread,
                ]} />
                <View style={styles.chatCardInner}>
                  {chat.otherUser?.avatar_path ? (
                    <CachedImage
                      source={{ uri: chat.otherUser.avatar_path }}
                      style={styles.avatarImage}
                    />
                  ) : (
                    <View
                      style={[
                        styles.avatar,
                        chat.fullName === t("chats.deletedMember") &&
                          styles.avatarMuted,
                      ]}
                    >
                      <Text style={styles.avatarText}>{chat.avatarLetter}</Text>
                    </View>
                  )}

                  <View style={styles.chatInfo}>
                    <View style={styles.topRow}>
                      <Text style={styles.name} numberOfLines={1}>
                        {chat.fullName}
                      </Text>

                      <Text style={styles.time}>{chat.timeLabel}</Text>
                    </View>

                    <View style={styles.bottomRow}>
                      <Text style={styles.lastMessage} numberOfLines={1}>
                        {chat.previewText}
                      </Text>

                      {chat.unreadCount > 0 && (
                        <View style={styles.unreadBadge}>
                          <Text style={styles.unreadBadgeText}>
                            {chat.unreadCount > 99 ? "99+" : chat.unreadCount}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  emptyBg: {
    flex: 1,
    backgroundColor: C.screen,
  },

  screen: {
    flex: 1,
    backgroundColor: C.screen,
  },

  loader: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: C.screen,
  },

  header: {
    paddingTop: 8,
    paddingBottom: 4,
    paddingHorizontal: 24,
    alignItems: "center",
  },

  title: {
    fontFamily: "Philosopher_700Bold",
    fontSize: 34,
    color: C.title,
    textAlign: "center",
  },

  subtitle: {
    fontFamily: "Philosopher_400Regular",
    fontSize: 13.5,
    letterSpacing: 2.5,
    color: C.caption,
    textAlign: "center",
    marginTop: 8,
  },

  tekmet: {
    alignSelf: "center",
    marginTop: 14,
    marginBottom: 6,
  },

  centerState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 28,
    paddingBottom: 60,
  },

  stateTitle: {
    fontFamily: "Philosopher_700Bold",
    fontSize: 22,
    color: C.title,
    marginBottom: 10,
    textAlign: "center",
  },

  stateText: {
    fontSize: 14.5,
    color: C.textMuted,
    textAlign: "center",
    lineHeight: 21,
    maxWidth: 320,
  },

  primaryShadow: {
    marginTop: 20,
    borderRadius: 18,
    shadowColor: C.shadowAccent,
    shadowOpacity: 0.45,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },

  buttonInner: {
    paddingVertical: 14,
    paddingHorizontal: 28,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
  },

  primaryButtonText: {
    color: C.onColor,
    fontSize: 16,
    fontWeight: "600",
  },

  list: {
    paddingHorizontal: 20,
    paddingTop: 6,
    // Запас снизу под парящую панель вкладок.
    paddingBottom: 120,
  },

  chatCard: {
    marginBottom: 10,
    backgroundColor: C.card,
    borderRadius: 18,
    borderWidth: 0.75,
    borderColor: C.line28,
    overflow: "hidden",
  },

  // Непрочитанный чат: мягкая фирменная зелень всего контейнера.
  chatCardUnread: {
    backgroundColor: C.accentTint10,
    borderColor: C.line45,
  },

  chatCardInner: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
  },

  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: C.accentFill,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  avatarMuted: {
    backgroundColor: C.avatarOff,
  },

  avatarImage: {
    width: 52,
    height: 52,
    borderRadius: 26,
    marginRight: 12,
    backgroundColor: C.imageStub,
  },

  avatarText: {
    color: C.onColor,
    fontSize: 20,
    fontWeight: "700",
  },

  chatInfo: {
    flex: 1,
    minWidth: 0,
  },

  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },

  name: {
    flex: 1,
    fontSize: 16.5,
    fontWeight: "600",
    color: C.title,
    marginRight: 10,
  },

  time: {
    fontSize: 12,
    color: C.textHint,
  },

  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  lastMessage: {
    flex: 1,
    fontSize: 14,
    color: C.textSoft,
    marginRight: 8,
  },

  unreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: C.badgeCount,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 6,
  },

  unreadBadgeText: {
    color: C.markerText,
    fontSize: 12,
    fontWeight: "700",
  },
});
