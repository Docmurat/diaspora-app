// Карточка ресурса («Знания → Ресурсы»), новый вид — 26.12.2026.
//
// Шапка: значок и название; ниже во всю ширину — описание; внизу —
// компактные кнопки «куда перейти»: Google Play, RuStore, App Store,
// Telegram, сайт. Какие из них показать — решает lib/resourceLinks.ts.
// Ссылка одна — её открывает и нажатие на всю карточку.

import { Feather, Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { hostOf, LinkKind, linksForDevice } from "../lib/resourceLinks";
import { isWideImage, ResourceItem } from "../services/resourcesService";
import CachedImage from "./CachedImage";
import { openLink } from "./LinkedText";
import { C } from "../lib/theme";
import { HoloEdge } from "./Shimmer";

type Props = {
  item: ResourceItem;
  lang: string;
  onEdit?: () => void; // есть — показываем карандаш
};

const COLLAPSED_LINES = 3;

function isLongText(text: string): boolean {
  return text.length > 140 || (text.match(/\n/g) || []).length >= 3;
}

const ICONS: Record<LinkKind, keyof typeof Ionicons.glyphMap> = {
  play: "logo-google-playstore",
  rustore: "bag-handle-outline",
  ios: "logo-apple",
  telegram: "paper-plane-outline",
  instagram: "logo-instagram",
  vk: "logo-vk",
  youtube: "logo-youtube",
  site: "globe-outline",
};

const NAMES: Partial<Record<LinkKind, string>> = {
  play: "Google Play",
  rustore: "RuStore",
  ios: "App Store",
  telegram: "Telegram",
  instagram: "Instagram",
  vk: "VK",
  youtube: "YouTube",
};

export default function ResourceCard({ item, lang, onEdit }: Props) {
  const [open, setOpen] = useState(false);
  const L = (ru: string, en: string, kb?: string) =>
    lang === "en" ? en : lang === "kb" && kb ? kb : ru;

  const { links, onlyFor } = linksForDevice(item);
  const single = links.length === 1 ? links[0].url : null;
  const long = isLongText(item.description);
  // Свёрнутый текст — сплошным абзацем: пустые строки съедали место, и
  // под текстом висело одинокое «…».
  const text =
    long && !open ? item.description.replace(/\s*\n\s*/g, " ") : item.description;
  const wide = isWideImage(item.image_url);

  const editButton = onEdit && (
    <TouchableOpacity
      hitSlop={10}
      activeOpacity={0.7}
      onPress={onEdit}
      style={styles.edit}
    >
      <Feather name="edit-2" size={15} color={C.textFaint} />
    </TouchableOpacity>
  );

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={single ? 0.85 : 1}
      disabled={!single}
      onPress={() => single && openLink(single)}
    >
      <HoloEdge of={styles.card} />
      {/* Горизонтальный логотип — своей строкой: в квадрате он теряется. */}
      {wide && (
        <View style={styles.wideRow}>
          <CachedImage
            source={{ uri: item.image_url as string }}
            style={styles.wideImage}
          />
          {editButton}
        </View>
      )}

      <View style={styles.head}>
        {!wide &&
          (item.image_url ? (
            <CachedImage source={{ uri: item.image_url }} style={styles.icon} />
          ) : (
            <View style={[styles.icon, styles.iconEmpty]}>
              <Text style={styles.iconLetter}>
                {item.title.trim()[0]?.toUpperCase() || "•"}
              </Text>
            </View>
          ))}
        <Text style={styles.title}>{item.title}</Text>
        {!wide && editButton}
      </View>

      <Text
        style={styles.text}
        numberOfLines={long && !open ? COLLAPSED_LINES : undefined}
      >
        {text}
      </Text>

      {long && (
        <TouchableOpacity
          hitSlop={8}
          activeOpacity={0.7}
          onPress={() => setOpen((v) => !v)}
          style={styles.more}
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

      {onlyFor && (
        <Text style={styles.onlyFor}>
          {onlyFor === "ios"
            ? L("Приложение только для iPhone", "iPhone app only")
            : L("Приложение только для Android", "Android app only")}
        </Text>
      )}

      <View style={styles.links}>
        {links.map((link) => (
          <TouchableOpacity
            key={link.url}
            activeOpacity={0.75}
            onPress={() => openLink(link.url)}
            style={styles.link}
          >
            <Ionicons name={ICONS[link.kind]} size={16} color={C.title} />
            <Text style={styles.linkText} numberOfLines={1}>
              {NAMES[link.kind] || hostOf(link.url)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </TouchableOpacity>
  );
}

const pointer =
  Platform.OS === "web" ? ({ cursor: "pointer" } as any) : ({} as any);

const styles = StyleSheet.create({
  card: {
    backgroundColor: C.card,
    borderRadius: 20,
    borderWidth: 0.75,
    borderColor: C.line20,
    padding: 16,
    marginBottom: 14,
    shadowColor: C.shadowDeep,
    shadowOpacity: 0.07,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },

  head: {
    flexDirection: "row",
    alignItems: "center",
  },

  icon: {
    width: 56,
    height: 56,
    borderRadius: 14,
    marginRight: 14,
    backgroundColor: C.imageStub,
  },

  iconEmpty: {
    alignItems: "center",
    justifyContent: "center",
  },

  iconLetter: {
    fontFamily: "Philosopher_700Bold",
    fontSize: 24,
    color: C.accent,
  },

  wideRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  wideImage: {
    width: 156,
    height: 52,
    borderRadius: 12,
    backgroundColor: C.imageStub,
  },

  title: {
    flex: 1,
    minWidth: 0,
    fontSize: 16.5,
    lineHeight: 22,
    fontWeight: "700",
    color: C.text,
  },

  edit: {
    alignSelf: "flex-start",
    padding: 4,
    marginLeft: 10,
    ...pointer,
  },

  text: {
    fontSize: 14.5,
    lineHeight: 21,
    color: C.textSoft,
    marginTop: 12,
  },

  more: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginTop: 4,
    gap: 2,
    ...pointer,
  },

  moreText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: C.accent,
  },

  onlyFor: {
    fontSize: 12.5,
    color: C.textFaint,
    marginTop: 12,
  },

  links: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 14,
  },

  link: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    height: 36,
    maxWidth: "100%",
    paddingHorizontal: 13,
    borderRadius: 12,
    backgroundColor: C.accentTint13,
    ...pointer,
  },

  linkText: {
    flexShrink: 1,
    fontSize: 13.5,
    fontWeight: "600",
    color: C.title,
  },
});
