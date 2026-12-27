// Афиша (Веха 74) — содержимое пилюли «Афиша» во вкладке «Знания».
// Вид и поведение — как у Ресурсов (Веха 71), решения владельца 21.12:
//  • ближайшие мероприятия сверху, по дате и времени;
//  • в карточке СНАЧАЛА дата, затем город (страна) и место, ниже —
//    картинка-квадрат, название и описание (длинное — свёрнуто до 3
//    строк, «Подробнее / Свернуть»);
//  • есть ссылка — карточка открывает её (стрелка внизу), нет — не
//    нажимается;
//  • прошедшие (со следующего дня после даты) спрятаны за кнопкой
//    «Прошедшие мероприятия» и показываются тусклыми, новые сверху;
//  • «Предложить мероприятие» — у всех (уходит модератору
//    обращением), карандаш на карточке — у основателя и модераторов.
//    Кнопка «+» (новое мероприятие) — в knowledge.tsx, общая с Ресурсами.
//
// Строки — INLINE по lang (ru/en; карачаевский пока не дан — русский,
// кнопки «Толуракъ / Къысхарт» — утверждены владельцем 21.12).

import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useOnline } from "../lib/offline";
import {
  EventItem,
  formatEventCity,
  formatEventDate,
  getCachedEvents,
  getEvents,
  isPastEvent,
  todayIso,
} from "../services/eventsService";
import { prettyUrl } from "../services/resourcesService";
import { Tekmet } from "./mingi";
import { usePullRefresh } from "../lib/usePullRefresh";
import CachedImage from "./CachedImage";
import { C } from "../lib/theme";
import { HoloEdge } from "./Shimmer";

const COLLAPSED_LINES = 3;
function isLongText(text?: string | null): boolean {
  if (!text) return false;
  const breaks = (text.match(/\n/g) || []).length;
  return text.length > 140 || breaks >= 3;
}

type Props = {
  lang: string;
  canManage: boolean;
};

export default function EventsSection({ lang, canManage }: Props) {
  const [events, setEvents] = useState<EventItem[]>(getCachedEvents() || []);
  const [loading, setLoading] = useState(!getCachedEvents());
  const [loadFailed, setLoadFailed] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [showArchive, setShowArchive] = useState(false);
  const isOnline = useOnline();

  const L = (ru: string, en: string, kb?: string) =>
    lang === "en" ? en : lang === "kb" && kb ? kb : ru;

  const load = useCallback(async () => {
    try {
      const list = await getEvents();
      setEvents(list);
      setLoadFailed(false);
    } catch (e) {
      console.log("Ошибка загрузки афиши:", e);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  // Открыли пилюлю и возврат с экранов «Добавить» / «Предложить».
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // Потяни вниз — обнови афишу (23.12).
  const pullRefresh = usePullRefresh(load);

  useEffect(() => {
    if (isOnline && loadFailed) load();
  }, [isOnline, loadFailed, load]);

  const today = todayIso();
  const upcoming = events.filter((e) => !isPastEvent(e, today));
  // Архив — новые сверху (сервер отдаёт по возрастанию даты).
  const past = events.filter((e) => isPastEvent(e, today)).reverse();

  const openLink = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch (e) {
      console.log("Не удалось открыть ссылку:", e);
    }
  };

  const renderCard = (item: EventItem, isPast: boolean) => {
    const long = isLongText(item.description);
    const open = !!expanded[item.id];

    return (
      <TouchableOpacity
        key={item.id}
        style={[styles.card, isPast && styles.cardPast]}
        activeOpacity={item.url ? 0.85 : 1}
        disabled={!item.url}
        onPress={() => item.url && openLink(item.url)}
      >
        <HoloEdge of={[styles.card, isPast && styles.cardPast]} />
        {/* Шапка: дата → город → место (решение владельца). */}
        <View style={styles.headTop}>
          <View style={styles.dateChip}>
            <Feather name="calendar" size={13} color={C.title} />
            <Text style={styles.dateText}>
              {formatEventDate(item, lang)}
            </Text>
          </View>

          {canManage && (
            <TouchableOpacity
              hitSlop={10}
              activeOpacity={0.7}
              onPress={() =>
                router.push({
                  pathname: "/event-edit" as any,
                  params: { id: item.id },
                })
              }
              style={styles.editButton}
            >
              <Feather name="edit-2" size={16} color={C.textFaint} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.placeRow}>
          <Feather name="map-pin" size={14} color={C.accent} />
          <View style={styles.placeBody}>
            <Text style={styles.cityText}>{formatEventCity(item)}</Text>
            {!!item.place && (
              <Text style={styles.placeText}>{item.place}</Text>
            )}
          </View>
        </View>

        <View style={styles.cardRow}>
          {!!item.image_url && (
            <CachedImage source={{ uri: item.image_url }} style={styles.cardImage} />
          )}

          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>{item.title}</Text>

            <Text
              style={styles.cardText}
              numberOfLines={long && !open ? COLLAPSED_LINES : undefined}
            >
              {item.description}
            </Text>

            {long && (
              <TouchableOpacity
                hitSlop={8}
                activeOpacity={0.7}
                onPress={() =>
                  setExpanded((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                }
                style={styles.moreButton}
              >
                <Text style={styles.moreText}>
                  {open
                    ? L("Свернуть", "Show less", "Къысхарт")
                    : L("Подробнее", "Show more", "Толуракъ")}
                </Text>
                <Feather
                  name={open ? "chevron-up" : "chevron-down"}
                  size={15}
                  color={C.accent}
                />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {!!item.url && (
          <View style={styles.cardBottom}>
            <Text style={styles.cardUrl} numberOfLines={1}>
              {prettyUrl(item.url)}
            </Text>
            <Feather name="arrow-up-right" size={20} color={C.accent} />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <ScrollView
      style={styles.listScroll}
      contentContainerStyle={styles.listContainer}
      showsVerticalScrollIndicator={false}
      refreshControl={pullRefresh}
    >
      {loadFailed && events.length > 0 && (
        <Text style={styles.offlineNote}>
          {L(
            "Без сети — показана сохранённая афиша",
            "Offline — showing the saved listings",
          )}
        </Text>
      )}

      {loading && events.length === 0 && (
        <ActivityIndicator color={C.accent} style={{ marginTop: 40 }} size="small" />
      )}

      {!loading && upcoming.length === 0 && (
        <View style={styles.emptyWrap}>
          <Tekmet style={styles.emptyTekmet} />
          <Text style={styles.emptyText}>
            {loadFailed && events.length === 0
              ? L(
                  "Не удалось загрузить афишу. Проверьте соединение.",
                  "Could not load the listings. Check your connection.",
                )
              : L(
                  "Ближайших мероприятий пока нет. Знаете о встрече или празднике для наших людей — предложите.",
                  "No upcoming events yet. Know of a gathering or celebration for our people? Suggest it.",
                )}
          </Text>
        </View>
      )}

      {upcoming.map((item) => renderCard(item, false))}

      {!loading && (
        <View style={styles.suggestWrap}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push("/suggest-event" as any)}
            style={styles.suggestButton}
          >
            <HoloEdge of={styles.suggestButton} />
            <Feather name="send" size={15} color={C.title} />
            <Text style={styles.suggestButtonText}>
              {L("Предложить мероприятие", "Suggest an event")}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Архив — спрятан, пока не нажали. */}
      {!loading && past.length > 0 && (
        <View style={styles.archiveWrap}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setShowArchive((v) => !v)}
            style={styles.archiveButton}
          >
            <Feather name="archive" size={15} color={C.textMuted} />
            <Text style={styles.archiveButtonText}>
              {showArchive
                ? L("Скрыть прошедшие", "Hide past events")
                : L(
                    `Прошедшие мероприятия (${past.length})`,
                    `Past events (${past.length})`,
                  )}
            </Text>
            <Feather
              name={showArchive ? "chevron-up" : "chevron-down"}
              size={15}
              color={C.textMuted}
            />
          </TouchableOpacity>
        </View>
      )}

      {showArchive && past.map((item) => renderCard(item, true))}

      {!loading && events.length > 0 && <Tekmet style={styles.footerTekmet} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  listScroll: {
    flex: 1,
  },

  // paddingBottom 120 — контент не прячется под капсулой вкладок.
  listContainer: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 120,
  },

  offlineNote: {
    fontSize: 12,
    color: C.textFaint,
    textAlign: "center",
    marginBottom: 10,
  },

  emptyWrap: {
    alignItems: "center",
    marginTop: 44,
    marginBottom: 8,
    paddingHorizontal: 12,
  },

  emptyTekmet: {
    marginBottom: 16,
  },

  emptyText: {
    fontSize: 14.5,
    lineHeight: 22,
    color: C.textMuted,
    textAlign: "center",
    maxWidth: 340,
  },

  card: {
    borderRadius: 18,
    borderWidth: 0.75,
    borderColor: C.line28,
    backgroundColor: C.card,
    padding: 14,
    marginBottom: 12,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  // Прошедшее — тусклое.
  cardPast: {
    opacity: 0.5,
    backgroundColor: C.cardPast,
  },

  headTop: {
    flexDirection: "row",
    alignItems: "center",
  },

  dateChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: C.chipSoft,
    flexShrink: 1,
  },

  dateText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: C.title,
    flexShrink: 1,
  },

  editButton: {
    marginLeft: "auto",
    paddingLeft: 10,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  placeRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    marginTop: 10,
    marginBottom: 10,
  },

  placeBody: {
    flex: 1,
    minWidth: 0,
  },

  cityText: {
    fontSize: 15,
    fontWeight: "600",
    color: C.text,
    marginTop: -1,
  },

  placeText: {
    fontSize: 13.5,
    lineHeight: 19,
    color: C.textMuted,
    marginTop: 1,
  },

  cardRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },

  cardImage: {
    width: 64,
    height: 64,
    borderRadius: 16,
    marginRight: 12,
    backgroundColor: C.imageStub,
  },

  cardBody: {
    flex: 1,
    minWidth: 0,
  },

  cardTitle: {
    fontSize: 16.5,
    fontWeight: "600",
    color: C.text,
  },

  cardText: {
    fontSize: 14.5,
    lineHeight: 21,
    color: C.textSoft,
    marginTop: 6,
  },

  moreButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginTop: 4,
    gap: 2,
  },

  moreText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: C.accent,
  },

  cardBottom: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
  },

  cardUrl: {
    flex: 1,
    minWidth: 0,
    fontSize: 12.5,
    color: C.textFaint,
    marginRight: 10,
  },

  suggestWrap: {
    alignItems: "center",
    marginTop: 14,
  },

  suggestButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 11,
    paddingHorizontal: 20,
    borderRadius: 18,
    borderWidth: 0.75,
    borderColor: C.line45,
    backgroundColor: C.buttonPlain,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  suggestButtonText: {
    fontSize: 14.5,
    fontWeight: "600",
    color: C.title,
  },

  archiveWrap: {
    alignItems: "center",
    marginTop: 22,
    marginBottom: 12,
  },

  archiveButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  archiveButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: C.textMuted,
  },

  footerTekmet: {
    alignSelf: "center",
    marginTop: 18,
  },
});
