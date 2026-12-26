// Архив Стены помощи + поиск (Веха 56).
// Все закрытые посты, новые сверху; строка поиска — по словам, терпимая
// к опечаткам (функция базы search_help_archive на pg_trgm ищет по тексту
// поста и по комментариям); чипы категорий — свой фильтр архива (не
// сохраняется). Нажатие на карточку → /help-post. Карточка общая с лентой
// (components/HelpPostCard).

import {
  Philosopher_400Regular,
  Philosopher_700Bold,
  useFonts,
} from "@expo-google-fonts/philosopher";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import HelpPostCard from "../components/HelpPostCard";
import { Tekmet } from "../components/mingi";
import { t, tCategory, useLanguage } from "../services/i18nService";
import { useSmartKeyboard } from "../lib/useSmartKeyboard";
import {
  HELP_CATEGORIES,
  HelpFeedItem,
  getHelpArchive,
} from "../services/helpService";
import { C, barStyle } from "../lib/theme";

export default function HelpArchiveScreen() {
  const lang = useLanguage(); // перерисовка при смене языка
  useSmartKeyboard(); // Веха 69: «умная клавиатура» включена на этом экране
  const insets = useSafeAreaInsets();
  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string[]>([]);
  const [filterOpen, setFilterOpen] = useState(false);
  const [posts, setPosts] = useState<HelpFeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Свежий запрос для проверки «не устарел ли ответ» (быстрый набор).
  const requestRef = useRef(0);

  const load = useCallback(async (q: string, cats: string[]) => {
    const myRequest = ++requestRef.current;
    setError("");
    try {
      const items = await getHelpArchive(q, cats);
      if (myRequest !== requestRef.current) return; // пришёл поздно
      setPosts(items);
    } catch (e: any) {
      console.log("Архив не загрузился:", e);
      if (myRequest !== requestRef.current) return;
      setPosts([]);
      setError(t("archive.error"));
    } finally {
      if (myRequest === requestRef.current) setLoading(false);
    }
  }, []);

  // Поиск с задержкой 400 мс после последней буквы — не дёргаем базу на
  // каждый символ.
  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => load(query, filter), query ? 400 : 0);
    return () => clearTimeout(timer);
  }, [query, filter, load]);

  const toggleCategory = (category: string) => {
    setFilter((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category],
    );
  };

  if (!fontsLoaded) {
    return <View style={styles.emptyBg} />;
  }

  const searching = query.trim().length >= 2;

  return (
    <View style={styles.screen}>
      <StatusBar style={barStyle} />

      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        {Platform.OS === "web" ? (
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="chevron-back" size={26} color={C.title} />
          </TouchableOpacity>
        ) : (
          <View style={styles.backButton} />
        )}

        <Text style={styles.headerTitle}>{t("archive.title")}</Text>

        <View style={styles.backButton} />
      </View>

      {/* Строка поиска — липкая, как в «Людях» */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={17} color={C.textHint} />
          <TextInput
            style={styles.searchInput}
            placeholder={t("archive.searchPh")}
            placeholderTextColor={C.placeholder}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity
              onPress={() => setQuery("")}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close-circle" size={18} color={C.textFaint} />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          style={[
            styles.filterIconButton,
            (filterOpen || filter.length > 0) && styles.filterIconButtonActive,
          ]}
          activeOpacity={0.8}
          onPress={() => setFilterOpen((v) => !v)}
          accessibilityLabel={t("a11y.categories")}
        >
          <Ionicons
            name="options-outline"
            size={18}
            color={filterOpen || filter.length > 0 ? C.onColor : C.title}
          />
        </TouchableOpacity>
      </View>

      {/* Веха 69: список сам добавляет место под клавиатуру — при
          открытом поиске можно докрутить до самой нижней карточки. */}
      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {filterOpen && (
          <View style={styles.filterPanel}>
            <View style={styles.chipsWrap}>
              {HELP_CATEGORIES.map((category) => {
                const active = filter.includes(category);
                return (
                  <TouchableOpacity
                    key={category}
                    style={[styles.chip, active && styles.chipActive]}
                    activeOpacity={0.75}
                    onPress={() => toggleCategory(category)}
                  >
                    <Text
                      style={[styles.chipText, active && styles.chipTextActive]}
                    >
                      {tCategory(category)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {filter.length > 0 && (
              <TouchableOpacity
                onPress={() => setFilter([])}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.resetText}>{t("archive.resetCats")}</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <Text style={styles.hint}>
          {searching
            ? t("archive.found", { N: loading ? "…" : posts.length })
            : t("archive.hint")}
        </Text>

        {loading && (
          <ActivityIndicator
            color={C.accent}
            style={{ marginTop: 30 }}
            size="small"
          />
        )}

        {!loading && !!error && <Text style={styles.errorText}>{error}</Text>}

        {!loading && !error && posts.length === 0 && (
          <View style={styles.emptyWrap}>
            <Tekmet style={styles.emptyTekmet} />
            <Text style={styles.emptyText}>
              {searching
                ? t("archive.empty.search")
                : filter.length > 0
                  ? t("archive.empty.filtered")
                  : t("archive.empty.all")}
            </Text>
          </View>
        )}

        {!loading &&
          posts.map((post) => (
            <HelpPostCard
              key={post.id}
              post={post}
              onPress={() =>
                router.push({
                  pathname: "/help-post" as any,
                  params: { id: post.id },
                })
              }
            />
          ))}

        {!loading && posts.length > 0 && <Tekmet style={styles.footerTekmet} />}
      </KeyboardAwareScrollView>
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

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingBottom: 6,
  },

  backButton: {
    width: 40,
    alignItems: "flex-start",
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  headerTitle: {
    flex: 1,
    fontFamily: "Philosopher_700Bold",
    fontSize: 24,
    color: C.title,
    textAlign: "center",
  },

  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 10,
  },

  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    borderRadius: 16,
    borderWidth: 0.75,
    borderColor: C.line45,
    backgroundColor: C.field,
    paddingHorizontal: 12,
  },

  searchInput: {
    flex: 1,
    fontSize: 14.5,
    color: C.text,
    paddingVertical: 0,
  },

  filterIconButton: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.field,
    borderWidth: 0.75,
    borderColor: C.line45,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  filterIconButtonActive: {
    backgroundColor: C.accentFill,
    borderColor: C.accentLine92,
  },

  container: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 60,
  },

  filterPanel: {
    borderRadius: 18,
    borderWidth: 0.75,
    borderColor: C.line28,
    backgroundColor: C.menu,
    padding: 14,
    marginBottom: 12,
  },

  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 0.75,
    borderColor: C.line45,
    backgroundColor: C.field,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  chipActive: {
    backgroundColor: C.accentFill,
    borderColor: C.accentLine92,
  },

  chipText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: C.textSoft,
  },

  chipTextActive: {
    color: C.onColor,
  },

  resetText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: C.textFaint,
    marginTop: 12,
  },

  hint: {
    fontSize: 12,
    color: C.textFaint,
    marginBottom: 12,
  },

  errorText: {
    fontSize: 13,
    color: C.dangerText,
    textAlign: "center",
    marginTop: 30,
  },

  emptyWrap: {
    alignItems: "center",
    marginTop: 44,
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

  footerTekmet: {
    alignSelf: "center",
    marginTop: 10,
  },
});
