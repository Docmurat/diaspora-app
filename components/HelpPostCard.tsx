// Карточка поста Стены помощи — одна на ленту и архив (Веха 56).
// Вид утверждён в Вехах 52–54: автор с профессией и датой, чип типа
// (или «Завершено» у закрытого), чип категории, метка «новое», пометка
// скрытого материала, текст до 4 строк, миниатюры открытых фото (до 3,
// «+N»), счётчики комментариев и фото. Карточка целиком открывает пост.

import { Ionicons } from "@expo/vector-icons";
import { Image, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { HelpFeedItem } from "../services/helpService";

import { t, tCategory } from "../services/i18nService";
import { splitLinks } from "../lib/links";
import CachedImage from "./CachedImage";
import ChatPhoto from "./ChatPhoto";
import { openLink } from "./LinkedText";
import { C, isDark } from "../lib/theme";
import { defaultAvatar } from "../lib/defaultAvatar";
import { HoloEdge } from "./Shimmer";

// Живые ссылки в тексте (Веха 67, решение владельца 10.09): адресные
// куски — нажимаемые и подчёркнутые. Что считать адресом — общее правило
// lib/links.ts (26.12.2026: и просто «сайт.ru»).
// Общая для карточек ленты и экрана поста (экспорт — как formatPostDate).
export function linkifyText(text: string, keyPrefix: string) {
  return splitLinks(text).map((part, i) =>
    part.url ? (
      <Text
        key={`${keyPrefix}-l${i}`}
        style={styles.linkText}
        onPress={() => openLink(part.url as string)}
      >
        {part.text}
      </Text>
    ) : (
      part.text
    ),
  );
}

// «сегодня 14:05», «вчера», «12 авг»
export function formatPostDate(iso: string): string {  const date = new Date(iso);
  const now = new Date();

  const sameDay = date.toDateString() === now.toDateString();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const wasYesterday = date.toDateString() === yesterday.toDateString();

  if (sameDay) {
    const hh = String(date.getHours()).padStart(2, "0");
    const mm = String(date.getMinutes()).padStart(2, "0");
    return t("card.today", { "ЧЧ:ММ": `${hh}:${mm}` });
  }

  if (wasYesterday) return t("card.yesterday");

  // Сокращения месяцев из словаря (в карачаевском — русские, решение владельца)
  const months = t("card.months").split(" · ");

  const suffix =
    date.getFullYear() !== now.getFullYear() ? ` ${date.getFullYear()}` : "";

  return `${date.getDate()} ${months[date.getMonth()]}${suffix}`;
}

export default function HelpPostCard({
  post,
  isNew = false,
  onPress,
}: {
  post: HelpFeedItem;
  isNew?: boolean;
  onPress: () => void;
}) {
  const authorName = post.author
    ? `${post.author.first_name || ""} ${post.author.last_name || ""}`.trim() ||
      t("post.member")
    : t("post.member");

  const isClosed = post.status === "archived";
  const isBlocked = post.status === "blocked"; // только у автора (Веха 57)
  // Объявление от основателя (Веха 67): красноватая карточка у всех,
  // без комментариев и категории; не архивируется и не блокируется.
  const isAnnouncement = post.postType === "announcement";

  // Объявление — «просто окно» (решение владельца 10.09): без автора и
  // аватара, только чип «Важно» и дата; текст ПОЛНОСТЬЮ, ссылки в нём
  // живые. Карточка НЕ открывает пост — нажимается только у самого
  // основателя (post.isMine): это его единственный путь к удалению.
  if (isAnnouncement) {
    const Wrapper: any = post.isMine ? TouchableOpacity : View;
    const wrapperProps = post.isMine
      ? {
          activeOpacity: 0.85,
          onPress,
        }
      : {};

    // Ссылки в тексте — живые (общая функция linkifyText).

    return (
      <Wrapper
        style={[styles.card, styles.cardAnnouncement]}
        {...wrapperProps}
      >
        <HoloEdge of={[styles.card, styles.cardAnnouncement]} />
        <View style={styles.announceTopRow}>
          <View style={styles.announceChip}>
            <Ionicons name="megaphone-outline" size={12} color={C.dangerTextDeep} />
            {/* ⚠️ По-русски на всех языках — ключ в сводную таблицу
                переводов при следующей правке (как заглушки демо). */}
            <Text style={styles.announceChipText}>Важно</Text>
          </View>
          <Text style={styles.cardDate}>{formatPostDate(post.createdAt)}</Text>
        </View>

        <Text style={styles.cardBody}>{linkifyText(post.body, post.id)}</Text>
      </Wrapper>
    );
  }

  return (
    <TouchableOpacity
      style={[
        styles.card,
        isClosed && styles.cardClosed,
        isBlocked && styles.cardBlocked,
      ]}
      activeOpacity={0.85}
      onPress={onPress}
    >
      <HoloEdge of={[
        styles.card,
        isClosed && styles.cardClosed,
        isBlocked && styles.cardBlocked,
      ]} />
      <View style={styles.cardTop}>
        <View style={styles.cardAuthor}>
          <CachedImage
            source={
              post.author?.avatar_path
                ? { uri: post.author.avatar_path }
                : defaultAvatar
            }
            style={[styles.cardAvatar, isClosed && styles.avatarClosed]}
          />

          <View style={styles.cardTopInfo}>
            <Text
              style={[styles.cardName, isClosed && styles.nameClosed]}
              numberOfLines={1}
            >
              {authorName}
            </Text>
            {!!post.author?.profession && (
              <Text style={styles.cardProfession} numberOfLines={1}>
                {post.author.profession}
              </Text>
            )}
            <Text style={styles.cardDate}>{formatPostDate(post.createdAt)}</Text>
          </View>
        </View>

        {isBlocked ? (
          <View style={styles.blockedChip}>
            <Ionicons name="hand-left" size={12} color={C.dangerTextDeep} />
            <Text style={styles.blockedChipText}>{t("card.blocked")}</Text>
          </View>
        ) : isClosed ? (
          <View style={styles.closedChip}>
            <Ionicons name="checkmark-circle" size={13} color={C.textMuted} />
            <Text style={styles.closedChipText}>{t("card.done")}</Text>
          </View>
        ) : (
          <View
            style={[
              styles.typeChip,
              post.postType === "offer" && styles.typeChipOffer,
            ]}
          >
            <Text
              style={[
                styles.typeChipText,
                post.postType === "offer" && styles.typeChipTextOffer,
              ]}
            >
              {t(post.postType === "offer" ? "newPost.type.offer" : "newPost.type.question")}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.categoryRow}>
        {/* У объявления категории нет — чип не показываем */}
        {!!post.category && (
          <View style={styles.categoryChip}>
            {!isClosed && !isBlocked && <HoloEdge of={styles.categoryChip} />}
            <Text style={styles.categoryChipText}>{tCategory(post.category)}</Text>
          </View>
        )}

        {isNew && (
          <View style={styles.newMark}>
            <View style={styles.newMarkDot} />
            <Text style={styles.newMarkText}>{t("card.new")}</Text>
          </View>
        )}

        {post.hasHidden && (
          <View style={styles.hiddenMark}>
            <Ionicons name="lock-closed" size={11} color={C.caption} />
            <Text style={styles.hiddenMarkText}>{t("card.hiddenMark")}</Text>
          </View>
        )}
      </View>

      <Text
        style={[styles.cardBody, isClosed && styles.bodyClosed]}
        numberOfLines={4}
      >
        {linkifyText(post.body, post.id)}
      </Text>

      {/* Миниатюры открытых фото — как в Threads: ряд до трёх,
          одна — пошире, две-три — квадратные. */}
      {post.thumbUrls.length > 0 && (
        <View style={styles.thumbRow}>
          {post.thumbUrls.map((url, i) => (
            <View
              key={`${post.id}-t${i}`}
              style={[
                styles.thumbWrap,
                post.thumbUrls.length === 1 && styles.thumbWrapSingle,
              ]}
            >
              {/* Лента из памяти телефона хранит адрес без подписи (до «?»):
                  фото берётся из памяти телефона сразу, а живая ссылка
                  подменяет его без мигания. */}
              <ChatPhoto
                liveUri={url.includes("?") ? url : null}
                memoryUri={url.split("?")[0]}
                cacheKey={url.split("?")[0]}
                style={styles.thumb}
              />
              {i === 2 && post.photoCount > 3 && (
                <View style={styles.thumbMore}>
                  <Text style={styles.thumbMoreText}>+{post.photoCount - 3}</Text>
                </View>
              )}
            </View>
          ))}
        </View>
      )}

      <View style={styles.cardFooter}>
        <View style={styles.footerItem}>
          <Ionicons name="chatbubble-outline" size={14} color={C.textFaint} />
          <Text style={styles.footerText}>{post.commentCount}</Text>
        </View>

        {post.photoCount > 0 && (
          <View style={styles.footerItem}>
            <Ionicons name="image-outline" size={14} color={C.textFaint} />
            <Text style={styles.footerText}>{post.photoCount}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  // Карточка поста — белая, по правилу списков (без стекла).
  card: {
    borderRadius: 18,
    borderWidth: 0.75,
    borderColor: C.line28,
    backgroundColor: C.card,
    padding: 14,
    marginBottom: 12,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  // Закрытый пост: чисто серый, без желтизны.
  // В светлой теме эти цвета равны обычным, в тёмных — серые.
  avatarClosed: isDark ? { opacity: 0.55 } : {},
  nameClosed: { color: C.closedName },
  bodyClosed: { color: C.closedBody },

  cardClosed: {
    backgroundColor: C.closedFill,
    borderColor: C.closedLine32,
  },

  // Заблокированный пост — виден только автору, красным (Веха 57)
  cardBlocked: {
    backgroundColor: C.dangerTint06,
    borderColor: C.dangerLine35,
  },

  // Объявление от основателя — красноватая карточка у всех (Веха 67);
  // рамка заметнее блокировки, чтобы не путались.
  cardAnnouncement: {
    backgroundColor: C.dangerTint08,
    borderColor: C.dangerLine55,
  },

  announceChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: C.dangerTint14,
  },

  announceChipText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: C.dangerTextDeep,
  },

  // Верх объявления: чип «Важно» слева, дата справа.
  announceTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  // Живая ссылка в тексте объявления.
  linkText: {
    color: C.title,
    textDecorationLine: "underline",
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  blockedChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: C.dangerTint12,
  },

  blockedChipText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: C.dangerTextDeep,
  },

  closedChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: C.closedTint14,
  },

  closedChipText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: C.textMuted,
  },

  cardTop: {
    flexDirection: "row",
    alignItems: "center",
  },

  cardAuthor: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
  },

  cardAvatar: {
    width: 40,
    height: 40,
    borderRadius: 13,
    marginRight: 10,
    backgroundColor: C.imageStub,
  },

  cardTopInfo: {
    flex: 1,
    minWidth: 0,
  },

  cardName: {
    fontSize: 14.5,
    fontWeight: "600",
    color: C.title,
  },

  cardProfession: {
    fontSize: 12,
    color: C.caption,
    marginTop: 1,
  },

  cardDate: {
    fontSize: 12,
    color: C.textFaint,
    marginTop: 1,
  },

  typeChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: C.accentTint14,
  },

  typeChipOffer: {
    backgroundColor: C.warnTint14,
  },

  typeChipText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: C.title,
  },

  typeChipTextOffer: {
    color: C.warnText,
  },

  categoryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 10,
  },

  categoryChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 11,
    borderWidth: 0.75,
    borderColor: C.line35,
  },

  categoryChipText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: C.textSoft,
  },

  newMark: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },

  newMarkDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: C.marker,
  },

  newMarkText: {
    fontSize: 11,
    fontWeight: "600",
    color: C.title,
  },

  hiddenMark: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },

  hiddenMarkText: {
    fontSize: 11,
    color: C.caption,
  },

  cardBody: {
    fontSize: 14.5,
    lineHeight: 21,
    color: C.text,
    marginTop: 9,
  },

  thumbRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 10,
  },

  thumbWrap: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: C.imageStub,
    maxWidth: "33%",
  },

  thumbWrapSingle: {
    aspectRatio: 16 / 10,
    maxWidth: "100%",
  },

  thumb: {
    width: "100%",
    height: "100%",
  },

  thumbMore: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: C.photoShade45,
    alignItems: "center",
    justifyContent: "center",
  },

  thumbMoreText: {
    color: C.onPhoto,
    fontSize: 16,
    fontWeight: "700",
  },

  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginTop: 10,
  },

  footerItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },

  footerText: {
    fontSize: 12,
    color: C.textFaint,
  },
});
