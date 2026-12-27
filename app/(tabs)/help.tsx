// Вкладка «Помощь» — лента Стены помощи (Вехи 52, 54).
// Карточки с чипами (категория + Вопрос/Предложение), окно фильтра по
// категориям, плавающая кнопка нового поста. При входе на вкладку пишем
// help_seen_at — точка на вкладке гаснет.
// Веха 54: фильтр — ПРОСТО фильтр ленты (запоминается, ни на что не
// влияет). Рядом — шестерёнка «Уведомления»: какие категории важны
// (точка + колокольчик) и включён ли колокольчик. Две настройки
// независимы; по умолчанию у всех «все категории» и колокольчик включён.
// «Где новое»: карточки важных постов новее прошлого захода помечены
// зелёной точкой; если фильтр их прячет — точка на кнопке фильтра, точки
// на чипах и строка «Новое в: …» (нажатие переключает фильтр). Точка на
// вкладке гаснет ТОЛЬКО когда лента с текущим фильтром показала новое.
// Веха 60 (пойманная ошибка): точки на чипах категорий гасли ВСЕ разом
// при первом нажатии на чип — потому что пересчитывались от только что
// записанного help_seen_at. Теперь считаются от замороженного момента
// визита (seenRef) и гаснут ПО ОДНОЙ: какую категорию лента показала
// (viewedCats), та и погасла. markHelpSeen уходит, когда показаны все.
// Веха 56: карточка вынесена в components/HelpPostCard (общая с архивом);
// справа от колокольчика — кнопка архива → /help-archive (поиск).

import {
  Philosopher_400Regular,
  Philosopher_700Bold,
  useFonts,
} from "@expo-google-fonts/philosopher";
import { Feather, Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import HelpPostCard from "../../components/HelpPostCard";
import TopBar from "../../components/TopBar";
import { getMyProfile } from "../../services/profileService";
import { Glass, Tekmet } from "../../components/mingi";
import {
  HELP_CATEGORIES,
  HelpFeedItem,
  getHelpFeed,
  getMyHelpSettings,
  getUnseenHelpInfo,
  markHelpSeen,
  saveMyHelpFilter,
  saveMyHelpNotifySettings,
} from "../../services/helpService";
import { subscribeToChanges } from "../../services/liveService";
import { readFeedCache, saveFeedCache } from "../../lib/chatCache";
import { amIDemo, getDemoFeed } from "../../lib/demoData";
import { useOfflineNote, useOnline } from "../../lib/offline";

import { t, tCategory, useLanguage } from "../../services/i18nService";
import { usePullRefresh } from "../../lib/usePullRefresh";
import { ui } from "../../lib/uiScale";
import { C, barStyle } from "../../lib/theme";
import { HoloEdge } from "../../components/Shimmer";
// Открытые посты (25.12.2026): живут, пока открыто приложение. Раньше
// список стирался при уходе с вкладки — а открыть пост и есть уход с
// вкладки, поэтому после возврата метка «новое» загоралась снова.
const openedPostIds = new Set<string>();

export default function HelpScreen() {
  const lang = useLanguage(); // перерисовка при смене языка
  const insets = useSafeAreaInsets(); // кнопка «+» — над островком вкладок
  // Демо-гость (Веха 66): читает Стену, но не пишет — «+» спрятан.
  const [isDemo, setIsDemo] = useState(false);
  useEffect(() => {
    getMyProfile()
      .then((p) => setIsDemo(!!p?.is_demo))
      .catch(() => {});
  }, []);
  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });

  const [posts, setPosts] = useState<HelpFeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filter, setFilter] = useState<string[]>([]);
  const [filterLoaded, setFilterLoaded] = useState(false);

  // «Где новое»: момент прошлого захода и категории с новыми важными
  // постами. seenRef держит момент до тех пор, пока не погасим точку —
  // иначе после markHelpSeen карточки мгновенно перестали бы быть «новыми».
  const [unseenCats, setUnseenCats] = useState<string[]>([]);
  // Категории с новым, которые лента УЖЕ показала за этот визит:
  // их точки погашены по одной (Веха 60).
  const [viewedCats, setViewedCats] = useState<string[]>([]);
  // undefined — ещё не знаем (сервер не ответил): меток «новое» пока нет.
  // null — человек на Стене впервые: новым считается всё. 25.12.2026:
  // раньше «не знаем» и «впервые» не различались, и при запуске ВСЕ посты
  // на секунду загорались как новые.
  const seenRef = useRef<string | null | undefined>(undefined);
  const [seenAt, setSeenAt] = useState<string | null | undefined>(undefined);
  const freezeSeen = (value: string | null | undefined) => {
    seenRef.current = value;
    setSeenAt(value);
  };
  // Когда за этот визит отметили «просмотрено» (см. уход с вкладки).
  const markedAtRef = useRef<string | null>(null);
  const seenLoadedRef = useRef(false);
  // Открытые на этой вкладке посты — у них метка «новое» гаснет сразу.
  const [openedIds, setOpenedIds] = useState<string[]>(() =>
    Array.from(openedPostIds),
  );
  // Те же «показанные категории», но без задержки: состояние React
  // обновляется не сразу, и проверка «всё показано» читала пустой
  // список — точка на вкладке не гасла (25.12.2026).
  const viewedCatsRef = useRef<string[]>([]);

  // Настройки уведомлений (Веха 54): важные категории и колокольчик.
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [notifyCategories, setNotifyCategories] = useState<string[]>([]);
  const [notifyNewPosts, setNotifyNewPosts] = useState(true);

  // Свежий фильтр для перезагрузок из подписки (замыкание не устаревает).
  const filterRef = useRef<string[]>([]);
  filterRef.current = filter;

  // Веха 70: лента показана из памяти телефона (последние 20 постов).
  const [fromCache, setFromCache] = useState(false);
  const offlineNote = useOfflineNote(fromCache);
  const shownRef = useRef(false);
  const isOnline = useOnline();

  const loadFeed = useCallback(async (categories: string[]) => {
    // Демо-аккаунт: придуманная витрина вместо настоящей ленты
    // (lib/demoData). Метки «новое» не ставим.
    if (await amIDemo()) {
      freezeSeen(new Date().toISOString());
      seenLoadedRef.current = true;
      setUnseenCats([]);
      setPosts(getDemoFeed(categories));
      setFromCache(false);
      shownRef.current = true;
      setLoading(false);
      return;
    }

    // 1) Сама лента. Не пришла — остаёмся на том, что уже видно, или
    //    показываем сохранённые на телефоне посты.
    //    Момент прошлого захода спрашиваем ОДНОВРЕМЕННО с лентой, чтобы
    //    свежие посты появились сразу с верными метками «новое».
    //    Точки считаем от ЗАМОРОЖЕННОГО момента визита, а не от базы:
    //    база после markHelpSeen уже «всё прочитано» (Веха 60).
    const infoPromise = getUnseenHelpInfo(
      seenLoadedRef.current ? seenRef.current : undefined,
    );
    let feed: HelpFeedItem[];
    try {
      feed = await getHelpFeed(categories);
    } catch (e) {
      console.log("Ошибка загрузки Стены помощи:", e);
      if (!shownRef.current) {
        const cached = await readFeedCache();
        if (cached && cached.length > 0) {
          setPosts(cached);
          setFromCache(true);
          shownRef.current = true;
        } else {
          setPosts([]);
        }
      }
      setLoading(false);
      return;
    }

    const info = await infoPromise; // ошибок не бросает

    setPosts(feed);
    setFromCache(false);
    shownRef.current = true;
    saveFeedCache(feed);

    try {
      // Где новое (по важным категориям), затем — умное гашение точки:
      // гасим только если текущий фильтр показывает ВСЕ категории с новым.
      if (info.seenAt === undefined) return; // не узнали — меток не ставим
      if (!seenLoadedRef.current) {
        // Момент прошлого захода запоминаем ОДИН раз за визит; при живых
        // обновлениях (и после markHelpSeen) не трогаем — иначе метка
        // «новое» слетала бы с непрочитанных постов при каждом новом.
        freezeSeen(info.seenAt);
        seenLoadedRef.current = true;
      }
      setUnseenCats(info.categories);

      // Какие категории с новым лента сейчас показывает — их точки
      // гаснут (по одной). Пустой фильтр показывает все.
      const shownNow =
        categories.length === 0
          ? info.categories
          : info.categories.filter((c) => categories.includes(c));

      const viewedNow = Array.from(
        new Set([...viewedCatsRef.current, ...shownNow]),
      );
      viewedCatsRef.current = viewedNow;
      setViewedCats(viewedNow);

      const shownAll = info.categories.every((c) => viewedNow.includes(c));

      if (shownAll) {
        // Все категории с новым показаны за визит (или новых в важных
        // категориях нет вовсе) — отмечаем «просмотрено»: точка на
        // вкладке гаснет, а при следующем заходе метки «новое» считаются
        // от этого момента. Карточки этого визита остаются «новыми»
        // (seenRef заморожен). 25.12.2026: раньше при пустом списке
        // важных категорий отметка не ставилась никогда — и посты
        // прочих категорий оставались «новыми» навсегда.
        markedAtRef.current = new Date().toISOString();
        markHelpSeen();
      }
    } catch (e) {
      // «Где новое» не посчиталось — лента всё равно на экране.
      console.log("Стена помощи: «где новое» не посчиталось:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  // Потяни вниз — обнови ленту с текущим фильтром (23.12).
  const pullRefresh = usePullRefresh(
    useCallback(() => loadFeed(filterRef.current), [loadFeed]),
  );

  // Сеть вернулась, а на экране сохранённая лента — освежаем.
  useEffect(() => {
    if (isOnline && fromCache) loadFeed(filterRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  // При входе на вкладку: гасим точку, тянем фильтр и ленту.
  useFocusEffect(
    useCallback(() => {
      let alive = true;

      (async () => {
        let categories = filterRef.current;

        // Первый заход: сразу — сохранённые посты, потом свежие.
        if (!shownRef.current && !(await amIDemo())) {
          const cached = await readFeedCache();
          if (alive && cached && cached.length > 0 && !shownRef.current) {
            setPosts(cached);
            setFromCache(true);
            shownRef.current = true;
            setLoading(false);
          }
        }

        if (!filterLoaded) {
          try {
            const settings = await getMyHelpSettings();
            categories = settings.filterCategories;
            if (alive) {
              setFilter(categories);
              setNotifyCategories(settings.notifyCategories);
              setNotifyNewPosts(settings.notifyNewPosts);
              setFilterLoaded(true);
            }
          } catch {
            categories = [];
          }
        }

        if (alive) loadFeed(categories);
      })();

      return () => {
        alive = false;
        // Ушёл с вкладки — при следующем заходе «новизна» считается заново.
        seenLoadedRef.current = false;
        // Метки показанных постов гасим сейчас, пока экран не виден, —
        // иначе при возврате они горели бы ещё секунду и пропадали.
        if (markedAtRef.current) {
          freezeSeen(markedAtRef.current);
          markedAtRef.current = null;
        }
        viewedCatsRef.current = [];
        setViewedCats([]);
      };
    }, [filterLoaded, loadFeed]),
  );

  // Переключить фильтр на категории с новым (нажатие на строку «Новое в»).
  const showUnseen = () => {
    if (liveUnseen.length === 0) return;
    const next = [...liveUnseen];
    setFilter(next);
    setLoading(true);
    loadFeed(next);
    saveMyHelpFilter(next).catch(() => {});
  };

  // Живая лента: новый пост появляется сам, без кнопки «Обновить».
  useEffect(() => {
    const unsubscribe = subscribeToChanges(
      "help-feed",
      [{ table: "help_posts" }],
      () => loadFeed(filterRef.current),
    );

    return unsubscribe;
  }, [loadFeed]);

  // «Все категории» в фильтре ленты: явная кнопка-сброс (Веха 65).
  const setFilterAll = () => {
    if (filter.length === 0) return; // уже всё видно
    setFilter([]);
    setLoading(true);
    loadFeed([]);
    saveMyHelpFilter([]).catch((e) => console.log("Фильтр не сохранился:", e));
  };

  const toggleCategory = (category: string) => {
    const next = filter.includes(category)
      ? filter.filter((c) => c !== category)
      : [...filter, category];

    setFilter(next);
    setLoading(true);
    loadFeed(next);

    // Сохраняем тихо: просто чтобы фильтр помнился между заходами.
    saveMyHelpFilter(next).catch((e) =>
      console.log("Фильтр не сохранился:", e),
    );
  };

  // Настройки уведомлений — сохраняем тихо при каждом изменении.
  const persistNotify = (categories: string[], bell: boolean) => {
    saveMyHelpNotifySettings(categories, bell).catch((e) =>
      console.log("Настройки уведомлений не сохранились:", e),
    );
  };

  const toggleNotifyCategory = (category: string) => {
    const next = notifyCategories.includes(category)
      ? notifyCategories.filter((c) => c !== category)
      : [...notifyCategories, category];
    setNotifyCategories(next);
    persistNotify(next, notifyNewPosts);
  };

  const setNotifyAll = () => {
    setNotifyCategories([]);
    persistNotify([], notifyNewPosts);
  };

  const toggleBell = () => {
    const next = !notifyNewPosts;
    setNotifyNewPosts(next);
    persistNotify(notifyCategories, next);
  };

  if (!fontsLoaded) {
    return <View style={styles.emptyBg} />;
  }

  // Категории с новым, которые текущий фильтр не показывает.
  // Живые (непогашенные) точки категорий: новое есть и лента их ещё
  // не показывала за этот визит (Веха 60).
  const liveUnseen = unseenCats.filter((c) => !viewedCats.includes(c));

  const hiddenUnseen =
    filter.length === 0 ? [] : liveUnseen.filter((c) => !filter.includes(c));

  return (
    <View style={styles.screen}>
      <StatusBar style={barStyle} />
      <TopBar />

      {/* Ленивая лента (24.12.2026): рисуются только видимые посты и
          немного вокруг — до 200 постов листаются так же гладко. Всё, что
          над постами (фильтры, колокольчик, пометки), — шапка списка. */}
      <FlatList
        data={loading ? [] : posts}
        keyExtractor={(post) => post.id}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={pullRefresh}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={7}
        // Пометка «новое» зависит от открытых постов; подписи — от языка.
        extraData={`${openedIds.join(",")}|${lang}|${seenAt}`}
        ListHeaderComponent={
          <>
            {/* Заголовок «Стена помощи» убран по решению владельца — больше
                света; остаётся только подзаголовок. */}
            <Text style={styles.subtitle}>{t("wall.subtitle")}</Text>

            {/* Кнопка фильтра + шестерёнка уведомлений */}
            <View style={styles.controlsRow}>
              <TouchableOpacity
                style={styles.filterButton}
                activeOpacity={0.8}
                onPress={() => {
                  setFilterOpen((v) => !v);
                  setNotifyOpen(false);
                }}
              >
                <HoloEdge of={styles.filterButton} />
                <Ionicons
                  name={filterOpen ? "options" : "options-outline"}
                  size={17}
                  color={C.title}
                />
                <Text style={styles.filterButtonText}>
                  {filter.length === 0
                    ? t("wall.allCategories")
                    : t("wall.categoriesCount", { N: filter.length })}
                </Text>
                {hiddenUnseen.length > 0 && <View style={styles.miniDot} />}
                <Ionicons
                  name={filterOpen ? "chevron-up" : "chevron-down"}
                  size={15}
                  color={C.caption}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.gearButton,
                  notifyOpen && styles.gearButtonActive,
                ]}
                activeOpacity={0.8}
                onPress={() => {
                  setNotifyOpen((v) => !v);
                  setFilterOpen(false);
                }}
                accessibilityLabel={t("a11y.wallNotify")}
              >
                <HoloEdge of={[
                  styles.gearButton,
                  notifyOpen && styles.gearButtonActive,
                ]} />
                <Ionicons
                  name={
                    notifyNewPosts
                      ? "notifications-outline"
                      : "notifications-off-outline"
                  }
                  size={18}
                  color={notifyOpen ? C.onColor : C.title}
                />
              </TouchableOpacity>

              {/* Архив с поиском (Веха 56) */}
              <TouchableOpacity
                style={styles.gearButton}
                activeOpacity={0.8}
                onPress={() => router.push("/help-archive" as any)}
                accessibilityLabel={t("a11y.wallArchive")}
              >
                <HoloEdge of={styles.gearButton} />
                <Ionicons name="search-outline" size={18} color={C.title} />
              </TouchableOpacity>
            </View>

            {filterOpen && (
              <View style={styles.filterPanel}>
                <HoloEdge of={styles.filterPanel} />
                <Text style={styles.notifyTitle}>{t("wall.filterTitle")}</Text>
                <Text style={styles.filterHint}>{t("wall.filterHint")}</Text>

                <View style={styles.chipsWrap}>
                  <TouchableOpacity
                    style={[
                      styles.chip,
                      filter.length === 0 && styles.chipActive,
                    ]}
                    activeOpacity={0.75}
                    onPress={setFilterAll}
                  >
                    <HoloEdge of={[
                      styles.chip,
                      filter.length === 0 && styles.chipActive,
                    ]} />
                    <Text
                      style={[
                        styles.chipText,
                        filter.length === 0 && styles.chipTextActive,
                      ]}
                    >
                      {t("wall.allCategories")}
                    </Text>
                  </TouchableOpacity>

                  {HELP_CATEGORIES.map((category) => {
                    const active = filter.includes(category);

                    return (
                      <TouchableOpacity
                        key={category}
                        style={[styles.chip, active && styles.chipActive]}
                        activeOpacity={0.75}
                        onPress={() => toggleCategory(category)}
                      >
                        <HoloEdge of={[styles.chip, active && styles.chipActive]} />
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}
                        >
                          {tCategory(category)}
                        </Text>
                        {liveUnseen.includes(category) && (
                          <View
                            style={[
                              styles.chipDot,
                              active && styles.chipDotOnActive,
                            ]}
                          />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {notifyOpen && (
              <View style={styles.filterPanel}>
                <HoloEdge of={styles.filterPanel} />
                <TouchableOpacity
                  style={styles.bellRow}
                  activeOpacity={0.75}
                  onPress={toggleBell}
                >
                  <Ionicons
                    name={
                      notifyNewPosts
                        ? "notifications-outline"
                        : "notifications-off-outline"
                    }
                    size={18}
                    color={C.title}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.bellTitle}>
                      {notifyNewPosts
                        ? t("wall.notifyOn")
                        : t("wall.notifyOff")}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.switchTrack,
                      notifyNewPosts && styles.switchTrackOn,
                    ]}
                  >
                    <View
                      style={[
                        styles.switchKnob,
                        notifyNewPosts && styles.switchKnobOn,
                      ]}
                    />
                  </View>
                </TouchableOpacity>

                <Text style={styles.filterHint}>{t("wall.notifyHint")}</Text>

                <View style={styles.chipsWrap}>
                  <TouchableOpacity
                    style={[
                      styles.chip,
                      notifyCategories.length === 0 && styles.chipActive,
                    ]}
                    activeOpacity={0.75}
                    onPress={setNotifyAll}
                  >
                    <HoloEdge of={[
                      styles.chip,
                      notifyCategories.length === 0 && styles.chipActive,
                    ]} />
                    <Text
                      style={[
                        styles.chipText,
                        notifyCategories.length === 0 && styles.chipTextActive,
                      ]}
                    >
                      {t("wall.allCategories")}
                    </Text>
                  </TouchableOpacity>

                  {HELP_CATEGORIES.map((category) => {
                    const active = notifyCategories.includes(category);

                    return (
                      <TouchableOpacity
                        key={`n-${category}`}
                        style={[styles.chip, active && styles.chipActive]}
                        activeOpacity={0.75}
                        onPress={() => toggleNotifyCategory(category)}
                      >
                        <HoloEdge of={[styles.chip, active && styles.chipActive]} />
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}
                        >
                          {tCategory(category)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Новое спрятано фильтром — подсказка, где именно; нажатие
                переключает фильтр на эти категории. */}
            {hiddenUnseen.length > 0 && (
              <TouchableOpacity
                style={styles.newInRow}
                activeOpacity={0.8}
                onPress={showUnseen}
              >
                <View style={styles.newInDot} />
                <Text style={styles.newInText} numberOfLines={2}>
                  {t("wall.newIn", {
                    категории: hiddenUnseen.map(tCategory).join(" · "),
                  })}
                </Text>
                <Ionicons name="arrow-forward" size={15} color={C.title} />
              </TouchableOpacity>
            )}

            {offlineNote && !loading && (
              <Text style={styles.offlineNote}>
                {lang === "en"
                  ? "Offline — showing the latest saved posts"
                  : "Без сети — показаны последние сохранённые посты"}
              </Text>
            )}

            {loading && (
              <ActivityIndicator
                color={C.accent}
                style={{ marginTop: 40 }}
                size="small"
              />
            )}

            {!loading && posts.length === 0 && (
              <View style={styles.emptyWrap}>
                <Tekmet style={styles.emptyTekmet} />
                <Text style={styles.emptyText}>
                  {filter.length > 0
                    ? t("wall.empty.filtered")
                    : t("wall.empty.all")}
                </Text>
              </View>
            )}
          </>
        }
        ListFooterComponent={
          !loading && posts.length > 0 ? (
            <Tekmet style={styles.footerTekmet} />
          ) : null
        }
        renderItem={({ item: post }) => {
          const isClosed = post.status === "archived";

          // «Новое» — любой чужой пост новее моего прошлого захода,
          // категория не важна (важные категории — только для точки и
          // колокольчика). Гаснет при открытии поста или при следующем
          // заходе на вкладку.
          const isNew =
            !isClosed &&
            !post.isMine &&
            !openedIds.includes(post.id) &&
            seenAt !== undefined &&
            (seenAt === null ||
              new Date(post.createdAt).getTime() > new Date(seenAt).getTime());

          // Карточка целиком открывает пост (решение владельца);
          // в профиль автора ведут аватарка и имя уже внутри поста.
          return (
            <HelpPostCard
              post={post}
              isNew={isNew}
              onPress={() => {
                openedPostIds.add(post.id);
                setOpenedIds((ids) =>
                  ids.includes(post.id) ? ids : [...ids, post.id],
                );
                router.push({
                  pathname: "/help-post" as any,
                  params: { id: post.id },
                });
              }}
            />
          );
        }}
      />

      {/* Новый пост — плавающая кнопка над капсулой вкладок */}
      {!isDemo && (
        <TouchableOpacity
          style={[styles.fabShadow, { bottom: ui(104) + insets.bottom }]}
          activeOpacity={0.85}
          onPress={() => router.push("/new-help-post" as any)}
        >
          <Glass
            radius={26}
            tintColor={C.accentFill}
            borderColor={C.glassEdge}
          >
            <View style={styles.fabInner}>
              <Feather name="plus" size={24} color={C.onColor} />
            </View>
          </Glass>
        </TouchableOpacity>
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

  // paddingBottom 120 — правило проекта: контент не должен навсегда
  // спрятаться под парящей капсулой вкладок.
  container: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 120,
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
    marginTop: 4,
    marginBottom: 16,
  },

  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 14,
  },

  filterButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 18,
    backgroundColor: C.field,
    borderWidth: 0.75,
    borderColor: C.line45,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  gearButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.field,
    borderWidth: 0.75,
    borderColor: C.line45,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  gearButtonActive: {
    backgroundColor: C.accentFill,
    borderColor: C.accentLine92,
  },

  notifyTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: C.title,
    marginBottom: 4,
  },

  // Переключатель теперь ПЕРВЫЙ в панели (Веха 65): линия-разделитель
  // и верхние отступы прежнего нижнего положения убраны, вместо них —
  // небольшой отступ снизу, отделяющий его от подписи и категорий.
  bellRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  bellTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: C.title,
  },

  bellHint: {
    fontSize: 11.5,
    color: C.textMuted,
    marginTop: 2,
  },

  switchTrack: {
    width: 40,
    height: 24,
    borderRadius: 12,
    backgroundColor: C.switchTrackOff,
    padding: 2,
    justifyContent: "center",
  },

  switchTrackOn: {
    backgroundColor: C.accentFill,
  },

  switchKnob: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: C.switchKnob,
  },

  switchKnobOn: {
    alignSelf: "flex-end",
  },

  miniDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.marker,
    marginLeft: 2,
  },

  chipDot: {
    position: "absolute",
    top: -3,
    right: -3,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: C.marker,
    borderWidth: 1.5,
    borderColor: C.markerEdge,
  },

  chipDotOnActive: {
    backgroundColor: C.markerOnAccent,
  },

  newInRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 16,
    backgroundColor: C.accentTint10,
    borderWidth: 0.75,
    borderColor: C.accentLine35,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  newInDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.marker,
  },

  newInText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "600",
    color: C.title,
  },

  filterHint2: {
    fontSize: 11.5,
    color: C.textFaint,
    marginTop: 10,
  },

  filterButtonText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: C.title,
  },

  filterPanel: {
    borderRadius: 18,
    borderWidth: 0.75,
    borderColor: C.line28,
    backgroundColor: C.menu,
    padding: 14,
    marginBottom: 16,
  },

  filterHint: {
    fontSize: 12.5,
    lineHeight: 18,
    color: C.textMuted,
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

  // Кнопка нового поста — над капсулой вкладок, чтобы не спорить с ней.
  fabShadow: {
    position: "absolute",
    right: 24,
    bottom: 104,
    borderRadius: 26,
    shadowColor: C.shadowAccent,
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
    zIndex: 30,
  },

  fabInner: {
    width: 52,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
  },

  // Веха 70: тихая подпись «без сети — показано сохранённое».
  offlineNote: {
    fontSize: 12,
    color: C.textFaint,
    textAlign: "center",
    marginBottom: 10,
  },
});
