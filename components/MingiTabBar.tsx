// Своя панель вкладок «Минги-Тау».
// Стандартная панель react-navigation подмешивала лишние элементы
// (точки под иконками) и криво считала высоту, поэтому рисуем сами:
// здесь ровно одна иконка на кнопку, без подписей.
//
// Панель — «парящая капсула» (как у Telegram): она лежит ПОВЕРХ экрана
// (position: absolute), контент проезжает под ней, а белая градиентная
// дымка (белый снизу → прозрачный сверху) мягко растворяет его.
// ⚠️ Поэтому у прокручиваемых вкладок в contentContainerStyle стоит
// paddingBottom: 120 — иначе последние строки навсегда спрячутся
// под капсулой.
//
// МЕТКА НА «ЧАТАХ» (закрытие п.6, хвост Вехи 47): зелёный кружок с
// суммарным числом непрочитанных. Живёт на liveService: слушает
// messages (пришло новое) и СВОЮ строку chat_participants (я прочитал
// чат — last_read_at сдвинулся, метка гаснет). Счёт — лёгкая функция
// getTotalUnread из chatService; при любой ошибке метка просто 0.
//
// ТОЧКА НА «ПОМОЩИ» (Вехи 52, 54): просто точка, без числа (решение
// владельца). Горит, если по ВАЖНЫМ для меня категориям
// (users.help_notify_categories; пусто = все) есть живые посты новее
// моего последнего захода на вкладку (users.help_seen_at). Фильтр ленты
// и колокольчик на точку не влияют. Слушает help_posts (новый пост →
// зажечься) и СВОЮ строку users (открыл вкладку или сменил важные
// категории → пересчёт). Счёт — hasUnseenHelpPosts из helpService;
// при любой ошибке точки просто нет.

import { Ionicons } from "@expo/vector-icons";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { supabase } from "../lib/supabase";
import { getTotalUnread } from "../services/chatService";
import { hasUnseenHelpPosts, onHelpSeen } from "../services/helpService";
import { subscribeToChanges } from "../services/liveService";
import { t, useLanguage } from "../services/i18nService";
import { getSessionUser } from "../lib/authFast";
import { C } from "../lib/theme";
import { HoloEdge } from "./Shimmer";

const ACTIVE_COLOR = C.tabActive;
const INACTIVE_COLOR = C.tabIdle;

type TabDef = {
  name: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconActive: keyof typeof Ionicons.glyphMap;
};

// Порядок кнопок в панели. Экраны, которых здесь нет
// (profile, favorites), кнопку не получают — они открываются иначе.
const TABS: TabDef[] = [
  {
    name: "index",
    label: "tab.people",
    icon: "people-outline",
    iconActive: "people",
  },
  {
    name: "help",
    label: "tab.help",
    icon: "megaphone-outline",
    iconActive: "megaphone",
  },
  {
    name: "knowledge",
    label: "tab.knowledge",
    icon: "book-outline",
    iconActive: "book",
  },
  {
    name: "chats",
    label: "tab.chats",
    icon: "chatbubbles-outline",
    iconActive: "chatbubbles",
  },
];

export default function MingiTabBar({ state, navigation }: BottomTabBarProps) {
  const lang = useLanguage(); // перерисовка при смене языка
  const insets = useSafeAreaInsets();

  const activeRouteName = state.routes[state.index]?.name;

  // Суммарное число непрочитанных для метки на вкладке «Чаты».
  const [unreadTotal, setUnreadTotal] = useState(0);

  // Точка на вкладке «Помощь»: есть непросмотренные посты по фильтру.
  const [helpDot, setHelpDot] = useState(false);

  useEffect(() => {
    let alive = true; // панель размонтировали — ничего не трогаем
    let unsubscribe: (() => void) | null = null;

    const refresh = async () => {
      const [total, hasUnseen] = await Promise.all([
        getTotalUnread(),
        hasUnseenHelpPosts(),
      ]);

      if (alive) {
        setUnreadTotal(total);
        setHelpDot(hasUnseen);
      }
    };

    // Стену просмотрели — пересчитать точку сразу, не дожидаясь базы.
    const offHelpSeen = onHelpSeen(refresh);

    (async () => {
      // Первый счёт сразу при появлении панели.
      refresh();

      // Для подписки на СВОИ строки нужен свой id.
      const {
        data: { user },
      } = await getSessionUser();

      if (!alive || !user?.id) return;

      unsubscribe = subscribeToChanges(
        "tabbar-unread",
        [
          { table: "messages" },
          {
            table: "chat_participants",
            filter: { column: "user_id", value: user.id },
          },
          // Стена помощи: новый/закрытый пост — пересчитать точку.
          { table: "help_posts" },
          // Своя строка users: открыл вкладку «Помощь» (help_seen_at
          // сдвинулся) или сменил важные категории — точка пересчитывается.
          { table: "users", filter: { column: "id", value: user.id } },
        ],
        refresh,
      );
    })();

    return () => {
      alive = false;
      offHelpSeen();
      if (unsubscribe) unsubscribe();
    };
  }, []);

  return (
    <View
      style={[
        styles.wrap,
        // Отступ снизу: безопасная зона телефона + воздух под капсулой.
        { paddingBottom: Math.max(insets.bottom, 8) + 10 },
      ]}
      pointerEvents="box-none"
    >
      {/* Градиентная дымка: белый снизу → прозрачный сверху.
          Заполняет всю «полку» панели, нажатия сквозь неё проходят
          к контенту под ней. */}
      <View style={styles.fade} pointerEvents="none">
        <Svg width="100%" height="100%" preserveAspectRatio="none">
          <Defs>
            {/* id уникальный — по правилу проекта для svg-градиентов в вебе */}
            <LinearGradient id="mingiTabBarFade" x1="0" y1="0" x2="0" y2="1">
              {/* 24.12.2026: тает плавно, по многим ступеням — без
                  заметного края, о который «обрывались» карточки. */}
              <Stop offset="0" stopColor={C.screen} stopOpacity="0" />
              <Stop offset="0.1" stopColor={C.screen} stopOpacity="0.04" />
              <Stop offset="0.22" stopColor={C.screen} stopOpacity="0.15" />
              <Stop offset="0.35" stopColor={C.screen} stopOpacity="0.33" />
              <Stop offset="0.48" stopColor={C.screen} stopOpacity="0.55" />
              <Stop offset="0.6" stopColor={C.screen} stopOpacity="0.74" />
              <Stop offset="0.72" stopColor={C.screen} stopOpacity="0.88" />
              <Stop offset="0.85" stopColor={C.screen} stopOpacity="0.97" />
              <Stop offset="1" stopColor={C.screen} stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="url(#mingiTabBarFade)"
          />
        </Svg>
      </View>

      <View style={styles.pill}>
        <HoloEdge of={styles.pill} />
        {TABS.map((tab) => {
          const route = state.routes.find((r) => r.name === tab.name);
          const isActive = activeRouteName === tab.name;
          const color = isActive ? ACTIVE_COLOR : INACTIVE_COLOR;

          const onPress = () => {
            if (!route) return;

            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });

            if (!isActive && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const showBadge = tab.name === "chats" && unreadTotal > 0;
          const showDot = tab.name === "help" && helpDot;

          return (
            <Pressable
              key={tab.name}
              onPress={onPress}
              style={styles.item}
              accessibilityRole="button"
              accessibilityLabel={
                showBadge
                  ? t("a11y.tabUnread", { вкладка: t(tab.label), N: unreadTotal })
                  : showDot
                    ? t("a11y.tabNewPosts", { вкладка: t(tab.label) })
                    : t(tab.label)
              }
              accessibilityState={{ selected: isActive }}
            >
              <View style={styles.iconWrap}>
                <Ionicons
                  name={isActive ? tab.iconActive : tab.icon}
                  size={26}
                  color={color}
                />

                {showBadge && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {unreadTotal > 99 ? "99+" : unreadTotal}
                    </Text>
                  </View>
                )}

                {showDot && <View style={styles.dot} />}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // «Полка» панели прибита к низу ПОВЕРХ экрана — контент едет под ней.
  // paddingTop — зона, где дымка тает кверху.
  wrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "transparent",
    paddingHorizontal: 16,
    paddingTop: 26,
  },

  // Слой градиентной дымки — растянут на всю «полку».
  fade: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },

  // Сама парящая капсула.
  pill: {
    flexDirection: "row",
    alignItems: "center",
    height: 60,
    borderRadius: 30,
    backgroundColor: C.panel,
    borderWidth: 0.75,
    borderColor: C.line28,

    // Мягкая тень в фирменном зелёном тоне.
    shadowColor: C.shadowDeep,
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
    ...(Platform.OS === "web"
      ? ({ boxShadow: C.boxShadowPanel } as any)
      : {}),
  },

  item: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  // Обёртка иконки — точка привязки метки (position: relative по умолчанию).
  iconWrap: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },

  // Зелёный кружок с числом — в тон меткам списка чатов.
  badge: {
    position: "absolute",
    top: -5,
    right: -11,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: C.marker,
    borderWidth: 1.5,
    borderColor: C.markerEdge,
    alignItems: "center",
    justifyContent: "center",
  },

  badgeText: {
    color: C.markerText,
    fontSize: 10,
    fontWeight: "700",
  },

  // Точка на «Помощи» — в тон метке чатов, но без числа.
  dot: {
    position: "absolute",
    top: -3,
    right: -6,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: C.marker,
    borderWidth: 1.5,
    borderColor: C.markerEdge,
  },
});
