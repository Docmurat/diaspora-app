import {
  Philosopher_400Regular,
  Philosopher_700Bold,
  useFonts,
} from "@expo-google-fonts/philosopher";
import { Feather, Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useNavigation } from "expo-router";
import {
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  FlatList,
  Animated,
  Easing,
  Image,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { useSafeAreaInsets } from "react-native-safe-area-context";

import TopBar from "../../components/TopBar";
import { formatLocations } from "../../components/locations";
import { Glass, MingiBackground, Tekmet } from "../../components/mingi";
import {
  addFavoriteToDb,
  removeFavoriteFromDb,
} from "../../services/favoritesService";
import { getMyProfile } from "../../services/profileService";
import {
  DirectoryUser,
  getMyFavoriteIds,
  PEOPLE_PAGE,
  searchPeople,
} from "../../services/userDirectoryService";
import { getAgeFromBirthDate } from "../../store/user";

import { readPeopleCache, savePeopleCache } from "../../lib/chatCache";
import { DEMO_USERS, amIDemo } from "../../lib/demoData";
import { useOfflineNote, useOnline } from "../../lib/offline";
import { useSmartKeyboard } from "../../lib/useSmartKeyboard";
import { t, useLanguage } from "../../services/i18nService";
import { usePullRefresh } from "../../lib/usePullRefresh";
import CachedImage from "../../components/CachedImage";
import { parseWorkplaces } from "../../components/workplaces";
import { searchLocally } from "../../lib/peopleSearch";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ui } from "../../lib/uiScale";
import { C } from "../../lib/theme";
import { defaultAvatar } from "../../lib/defaultAvatar";
import { HoloEdge } from "../../components/Shimmer";

type PreparedUser = DirectoryUser & {
  fullName: string;
};

const prepare = (user: DirectoryUser): PreparedUser => ({
  ...user,
  fullName: `${user.first_name} ${user.last_name}`,
});

// Плашка «Укажите место работы» закрыта — больше не показываем.
const WORK_BANNER_KEY = "mingi.workBanner.closed.v1";

// До поиска — живой фон с боке. Как только показан список, фон обычный белый,
// чтобы карточки читались спокойно.
function ScreenBackground({
  alive,
  children,
}: {
  alive: boolean;
  children: ReactNode;
}) {
  if (alive) {
    return <MingiBackground idPrefix="ppl">{children}</MingiBackground>;
  }

  return <View style={styles.whiteScreen}>{children}</View>;
}

export default function HomeScreen() {
  const lang = useLanguage(); // перерисовка при смене языка
  useSmartKeyboard(); // Веха 69: «умная клавиатура» включена на этом экране
  const insets = useSafeAreaInsets();
  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });

  const [query, setQuery] = useState("");
  // Первые страницы «Все» и «Мои» — чтобы вкладки открывались сразу.
  const [firstAll, setFirstAll] = useState<PreparedUser[]>([]);
  const [firstSaved, setFirstSaved] = useState<PreparedUser[]>([]);
  // То, что сейчас в списке (Веха 85: приходит с сервера по 30 анкет).
  const [people, setPeople] = useState<PreparedUser[]>([]);
  const [peopleTotal, setPeopleTotal] = useState(0);
  const [finding, setFinding] = useState(false); // идёт поиск
  const [loadingMore, setLoadingMore] = useState(false);
  const requestRef = useRef(0); // ответ на старый запрос не показываем
  const demoRef = useRef(false);
  // Предложение указать место работы (Веха 85): один раз, закрывается.
  const [workBanner, setWorkBanner] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  // «Все» — всё сообщество, «Мои» — сохранённые закладкой (бывшее избранное)
  const [mode, setMode] = useState<"all" | "saved">("all");
  const [loading, setLoading] = useState(true);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  // Веха 70: сколько всего людей («Нас уже N») и показан ли список из
  // памяти телефона (без сети — первые 50 + закладки).
  const [total, setTotal] = useState(0);
  const [fromCache, setFromCache] = useState(false);
  const offlineNote = useOfflineNote(fromCache);
  const shownRef = useRef(false);
  const isOnline = useOnline();

  // Что ищем прямо сейчас. Ref — чтобы загрузка при возврате на экран
  // видела свежие значения и не пересоздавалась на каждую букву.
  const activeQuery = query.trim();
  const viewRef = useRef({ query: "", saved: false, shown: 0 });
  viewRef.current = {
    query: activeQuery,
    saved: mode === "saved",
    shown: people.length,
  };

  // Найти людей под текущий запрос и вкладку. keep — сколько анкет уже
  // пролистано: при возврате из профиля список не укорачивается.
  const findPeople = useCallback(async (keep = 0) => {
    const { query: text, saved } = viewRef.current;
    const request = ++requestRef.current;

    if (demoRef.current) {
      // «Мои» отберёт visibleResults: закладки демо живут на экране.
      const found = searchLocally(DEMO_USERS, text).map(prepare);
      setPeople(found);
      setPeopleTotal(found.length);
      return;
    }

    setFinding(true);
    try {
      const found = await searchPeople({
        query: text,
        saved,
        limit: Math.max(PEOPLE_PAGE, Math.min(keep, 200)),
      });
      if (request !== requestRef.current) return;
      const prepared = found.items.map(prepare);
      setPeople(prepared);
      setPeopleTotal(found.total);
      setFromCache(false);
      if (!text) (saved ? setFirstSaved : setFirstAll)(prepared);
    } catch (e) {
      if (request !== requestRef.current) return;
      console.log("Поиск людей не удался:", e);
      // Без сети ищем среди сохранённых на телефоне.
      const cached = await readPeopleCache();
      if (request !== requestRef.current || !cached) return;
      const base = saved
        ? cached.users.filter((user) => cached.favoriteIds.includes(user.id))
        : cached.users;
      const found = searchLocally(base, text).map(prepare);
      setPeople(found);
      setPeopleTotal(found.length);
      setFromCache(true);
    } finally {
      if (request === requestRef.current) setFinding(false);
    }
  }, []);

  // Долистали до конца — следующая страница.
  const loadMore = async () => {
    if (
      loadingMore ||
      finding ||
      fromCache ||
      isDemo ||
      people.length === 0 ||
      people.length >= peopleTotal
    ) {
      return;
    }
    const request = requestRef.current;
    setLoadingMore(true);
    try {
      const next = await searchPeople({
        query: activeQuery,
        saved: mode === "saved",
        offset: people.length,
      });
      if (request !== requestRef.current) return;
      setPeopleTotal(next.total);
      setPeople((prev) => {
        const have = new Set(prev.map((user) => user.id));
        return [
          ...prev,
          ...next.items.map(prepare).filter((user) => !have.has(user.id)),
        ];
      });
    } catch (e) {
      console.log("Следующая страница не загрузилась:", e);
    } finally {
      setLoadingMore(false);
    }
  };

  const loadUsers = useCallback(async () => {
    // Демо-аккаунт: вместо настоящих участников — придуманная витрина
    // (lib/demoData). Сервер и память телефона не трогаем.
    if (await amIDemo()) {
      demoRef.current = true;
      setIsDemo(true);
      setFirstAll(DEMO_USERS.map(prepare));
      setTotal(DEMO_USERS.length);
      setFromCache(false);
      shownRef.current = true;
      setLoading(false);
      findPeople();
      return;
    }

    try {
      // Первый показ: сразу — сохранённые на телефоне, потом свежие.
      if (!shownRef.current) {
        const cached = await readPeopleCache();
        if (cached && cached.users.length > 0) {
          const saved = cached.users.map(prepare);
          setFirstAll(saved);
          setFirstSaved(
            saved.filter((user) => cached.favoriteIds.includes(user.id)),
          );
          setPeople(saved);
          setPeopleTotal(saved.length);
          setFavoriteIds(cached.favoriteIds);
          setTotal(cached.total);
          setFromCache(true);
          shownRef.current = true;
          setLoading(false);
        } else {
          setLoading(true);
        }
      }

      // Список под текущий запрос — отдельно, остальное его не ждёт.
      const refreshed = findPeople(viewRef.current.shown);

      const [all, saved, favorites, myProfile] = await Promise.all([
        searchPeople({ limit: 50 }),
        searchPeople({ saved: true, limit: 50 }),
        getMyFavoriteIds(),
        getMyProfile().catch(() => null),
      ]);

      setIsDemo(!!myProfile?.is_demo);
      setFirstAll(all.items.map(prepare));
      setFirstSaved(saved.items.map(prepare));
      setFavoriteIds(favorites);
      setTotal(all.total);
      savePeopleCache(all.items, saved.items, favorites, all.total);

      const closed = await AsyncStorage.getItem(WORK_BANNER_KEY).catch(
        () => "1",
      );
      setWorkBanner(
        !!myProfile &&
          myProfile.moderation_status === "approved" &&
          parseWorkplaces(myProfile.workplaces).length === 0 &&
          !closed,
      );

      await refreshed;
      shownRef.current = true;
    } catch (e) {
      // Список уже на экране (свежий или из памяти) — не стираем его.
      console.log("Ошибка загрузки пользователей:", e);
    } finally {
      setLoading(false);
    }
  }, [findPeople]);

  const closeWorkBanner = () => {
    setWorkBanner(false);
    AsyncStorage.setItem(WORK_BANNER_KEY, "1").catch(() => {});
  };

  // Потяни вниз — обнови список людей (23.12).
  const pullRefresh = usePullRefresh(loadUsers);

  useFocusEffect(
    useCallback(() => {
      loadUsers();
    }, [loadUsers]),
  );

  // Сеть вернулась, а на экране сохранённый список — освежаем.
  useEffect(() => {
    if (isOnline && fromCache) loadUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  // Нажатие на вкладку «Люди» сразу открывает список.
  // Главный экран остаётся при запуске приложения и после «Сбросить поиск».
  const navigation = useNavigation();

  useEffect(() => {
    const unsubscribe = navigation.addListener("tabPress" as any, () => {
      setIsSearching(true);
    });

    return unsubscribe;
  }, [navigation]);

  // Набирают запрос или сменили вкладку. Букв ждём 0,3 с, чтобы не
  // спрашивать сервер на каждое нажатие.
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false; // первый показ загружает loadUsers
      return;
    }
    requestRef.current++; // ответы на прежний запрос больше не нужны
    if (!activeQuery) {
      const first = mode === "saved" ? firstSaved : firstAll;
      setPeople(first);
      setPeopleTotal(first.length);
    }
    const timer = setTimeout(() => findPeople(), activeQuery ? 300 : 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeQuery, mode]);

  // В «Моих» снятая закладка убирает карточку сразу.
  const visibleResults = useMemo(
    () =>
      mode === "saved"
        ? people.filter((user) => favoriteIds.includes(user.id))
        : people,
    [mode, people, favoriteIds],
  );
  // С какой карточки начинаются «Возможно, подойдёт».
  const firstMaybe = visibleResults.findIndex((user) => user.match === 2);

  // Список виден при поиске и всегда в режиме «Мои»
  const showList = isSearching || mode === "saved";

  const openUser = (user: PreparedUser) => {
    router.push({
      pathname: "/user-profile",
      params: {
        id: user.id,
        name: user.fullName,
        category: user.category || "",
        profession: user.profession || "",
        city: user.city || "",
        country: user.country || "",
        birthDate: user.birth_date || "",
        telegram: user.telegram || "",
        bio: user.bio || "",
        extraInfo: user.extra_info || "",
        avatarUri: user.avatar_path || "",
      },
    });
  };

  // Кнопка «Помочь проекту» ведёт на экран «О проекте» (Веха 60):
  // там и рассказ, и идеи/замечания, и добровольная поддержка.
  const handleSupport = () => {
    router.push("/about-project" as any);
  };

  const handleSearch = () => {
    setIsSearching(true);
  };

  const toggleFavorite = async (user: PreparedUser) => {
    const isFav = favoriteIds.includes(user.id);

    // Демо: закладка живёт только на экране, на сервер не уходит.
    if (isDemo) {
      setFavoriteIds((prev) =>
        isFav ? prev.filter((id) => id !== user.id) : [...prev, user.id],
      );
      return;
    }

    // Сначала мгновенно меняем закладку на экране, потом сообщаем серверу.
    // Если сервер откажет — возвращаем как было.
    if (isFav) {
      setFavoriteIds((prev) => prev.filter((id) => id !== user.id));
    } else {
      setFavoriteIds((prev) => [...prev, user.id]);
    }

    try {
      if (isFav) {
        await removeFavoriteFromDb(user.id);
      } else {
        await addFavoriteToDb(user.id);
      }
    } catch (e) {
      console.log("Ошибка изменения избранного:", e);
      if (isFav) {
        setFavoriteIds((prev) => [...prev, user.id]);
      } else {
        setFavoriteIds((prev) => prev.filter((id) => id !== user.id));
      }
    }
  };

  // Скользящий штрих под вкладками «Все / Избранные»: замеряем ширину
  // полосы вкладок и плавно перевозим штрих под активное слово.
  // ВАЖНО: блок стоит ДО ранних выходов (fontsLoaded / loading) —
  // таково правило React для подобных блоков.
  const [tabsWidth, setTabsWidth] = useState(0);
  const underlineX = useRef(new Animated.Value(0)).current;
  const underlineReady = useRef(false);

  useEffect(() => {
    if (!tabsWidth) return;
    const half = tabsWidth / 2;
    const target = (mode === "saved" ? half : 0) + half / 2 - 40;

    if (!underlineReady.current) {
      underlineReady.current = true;
      underlineX.setValue(target);
      return;
    }

    Animated.timing(underlineX, {
      toValue: target,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [mode, tabsWidth, underlineX]);

  if (!fontsLoaded) {
    return <View style={styles.whiteScreen} />;
  }

  if (loading && !showList && total === 0) {
    return (
      <MingiBackground idPrefix="pplload">
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={C.accent} />
        </View>
      </MingiBackground>
    );
  }

  // Строка поиска с фильтрами. На главной живёт внутри страницы,
  // в режиме списка — прибита сверху и не зависит от прокрутки.
  const searchBar = (
    <>
      <View style={styles.searchRow}>
        <View style={[styles.inputPlain, styles.inputWrap]}>
          <HoloEdge of={[styles.inputPlain, styles.inputWrap]} />
          <View style={styles.inputInner}>
            <TextInput
              placeholder={t("people.searchPh")}
              placeholderTextColor={C.placeholder}
              style={styles.input}
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={handleSearch}
              underlineColorAndroid="transparent"
              returnKeyType="search"
            />

            {showList && query.length > 0 && (
              <TouchableOpacity
                onPress={() => setQuery("")}
                activeOpacity={0.7}
                style={styles.clearButton}
                hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={18} color={C.textHint} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {!showList && (
          <TouchableOpacity
            style={styles.searchButtonShadow}
            onPress={handleSearch}
            activeOpacity={0.85}
          >
            <View style={styles.searchButtonPlain}>
              <View style={styles.searchButtonInner}>
                <Ionicons name="arrow-forward" size={18} color={C.onColor} />
              </View>
            </View>
          </TouchableOpacity>
        )}
      </View>

      {showList && (
        <View
          style={styles.modeRow}
          onLayout={(e) => setTabsWidth(e.nativeEvent.layout.width)}
        >
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              setQuery("");
              setMode("all");
            }}
            style={styles.modeTab}
            hitSlop={{ top: 8, bottom: 8 }}
          >
            <Text
              style={[
                styles.modeTabText,
                mode === "all" && styles.modeTabTextActive,
              ]}
            >
              {t("people.tab.all")}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              setQuery("");
              setMode("saved");
            }}
            style={styles.modeTab}
            hitSlop={{ top: 8, bottom: 8 }}
          >
            <Text
              style={[
                styles.modeTabText,
                mode === "saved" && styles.modeTabTextActive,
              ]}
            >
              {t("people.tab.saved")}
            </Text>
          </TouchableOpacity>

          <Animated.View
            style={[
              styles.modeUnderline,
              tabsWidth === 0 && { opacity: 0 },
              { transform: [{ translateX: underlineX }] },
            ]}
          />
        </View>
      )}
    </>
  );

  return (
    <ScreenBackground alive={!showList}>
      {showList && <TopBar transparent />}

      {!showList && (
        <TouchableOpacity
          onPress={handleSupport}
          activeOpacity={0.85}
          style={[styles.supportButton, { marginTop: insets.top + 16 }]}
        >
          <Glass
            radius={999}
            tintColor={C.pinkFill}
            borderColor={C.pinkEdge}
            borderWidth={1}
          >
            <View style={styles.supportInner}>
              <Ionicons name="heart-outline" size={16} color={C.pinkText} />
              <Text style={styles.supportText}>{t("people.support")}</Text>
            </View>
          </Glass>
        </TouchableOpacity>
      )}

      {!showList && (
        <Text style={styles.supportHint}>{t("people.supportHint")}</Text>
      )}

      {showList && <View style={styles.listHeader}>{searchBar}</View>}

      {/* Веха 69: прокрутка сама следит за клавиатурой. На главной
          строка поиска поднимается над клавиатурой; в списке можно
          докрутить до последней карточки при открытой клавиатуре. */}
      {!showList ? (
        <KeyboardAwareScrollView
          refreshControl={pullRefresh}
          bottomOffset={16}
          contentContainerStyle={[
            styles.container,
            showList && styles.containerList,
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {!showList && (
            <View style={styles.halfTop}>
              <Text style={styles.title}>{t("people.title")}</Text>
              <Text style={styles.subtitle}>{t("common.brandCaps")}</Text>

              <Tekmet style={styles.tekmet} />
            </View>
          )}

          {!showList && <View style={styles.stickyBar}>{searchBar}</View>}

          <View style={!showList && styles.halfBottom}>
            {!showList && total > 0 && (
              <View style={styles.counterRow}>
                <Text style={styles.counterLabel}>
                  {t("people.counterLabel")}
                </Text>
                <Text style={styles.counterValue}>{total}</Text>
              </View>
            )}
          </View>
        </KeyboardAwareScrollView>
      ) : (
        // Ленивый список участников (24.12.2026): рисуются только видимые
        // карточки и немного вокруг — сотни участников листаются гладко.
        // Прокрутка та же, что следит за клавиатурой (Веха 69).
        <FlatList
          data={visibleResults}
          keyExtractor={(user) => user.id}
          // Перерисовать карточки при смене закладок или языка.
          extraData={`${favoriteIds.join(",")}|${lang}|${firstMaybe}`}
          onEndReached={loadMore}
          onEndReachedThreshold={0.6}
          renderScrollComponent={(props) => (
            <KeyboardAwareScrollView {...props} bottomOffset={16} />
          )}
          refreshControl={pullRefresh}
          contentContainerStyle={[styles.container, styles.containerList]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={9}
          ListHeaderComponent={
            <>
              {!!offlineNote && (
                <Text style={styles.offlineNote}>
                  {lang === "en"
                    ? "Offline — showing saved members"
                    : "Без сети — показаны сохранённые участники"}
                </Text>
              )}
              {workBanner && !isDemo && mode === "all" && !activeQuery && (
                <View style={styles.workBanner}>
                  <Text style={styles.workBannerText}>{t("work.banner")}</Text>
                  <TouchableOpacity
                    onPress={() => router.push("/edit-profile")}
                    activeOpacity={0.8}
                    hitSlop={8}
                  >
                    <Text style={styles.workBannerAdd}>
                      {t("work.bannerAdd")}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={closeWorkBanner}
                    activeOpacity={0.7}
                    hitSlop={{ top: 12, bottom: 12, left: 4, right: 12 }}
                  >
                    <Ionicons name="close" size={18} color={C.textMuted} />
                  </TouchableOpacity>
                </View>
              )}
            </>
          }
          ListEmptyComponent={
            finding || loading ? (
              <ActivityIndicator style={{ marginTop: 40 }} color={C.accent} />
            ) : (
              <Text style={styles.emptyText}>
                {mode === "saved" && !activeQuery
                  ? t("people.empty.saved")
                  : t("people.empty.search")}
              </Text>
            )
          }
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator style={{ marginTop: 20 }} color={C.accent} />
            ) : (
              <Tekmet style={styles.footerTekmet} />
            )
          }
          renderItem={({ item: user, index }) => {
            const age = user.birth_date
              ? getAgeFromBirthDate(user.birth_date)
              : "";

            // Все места работы через запятую, без городов.
            const work = parseWorkplaces(user.workplaces)
              .map((item) => item.org)
              .join(", ");

            return (
              <>
                {index === firstMaybe && (
                  <Text style={styles.maybeTitle}>{t("people.maybe")}</Text>
                )}
                <View style={styles.card}>
                  <View style={styles.cardContent}>
                    <TouchableOpacity
                      style={styles.userMain}
                      activeOpacity={0.85}
                      onPress={() => openUser(user)}
                    >
                      <CachedImage
                        source={
                          user.avatar_path
                            ? { uri: user.avatar_path }
                            : defaultAvatar
                        }
                        style={styles.avatar}
                      />

                      <View style={styles.info}>
                        <Text style={styles.name} numberOfLines={2}>
                          {user.fullName}
                        </Text>
                        {!!age && (
                          <Text style={styles.age}>
                            {t("common.ageSuffix", { возраст: age })}
                          </Text>
                        )}
                        <Text style={styles.profession}>
                          {user.profession || "—"}
                        </Text>
                        <Text style={styles.location}>
                          {formatLocations(user.country, user.city) || "—"}
                        </Text>
                        {!!work && (
                          <View style={styles.workRow}>
                            <Ionicons
                              name="briefcase-outline"
                              size={13}
                              color={C.textMuted}
                            />
                            <Text style={styles.workText} numberOfLines={2}>
                              {work}
                            </Text>
                          </View>
                        )}
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.favoriteButton}
                      onPress={() => toggleFavorite(user)}
                      activeOpacity={0.7}
                      hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
                    >
                      <Ionicons
                        name={
                          favoriteIds.includes(user.id)
                            ? "bookmark"
                            : "bookmark-outline"
                        }
                        size={20}
                        color={C.accent}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            );
          }}
        />
      )}

      {showList && !isDemo && (
        <TouchableOpacity
          style={[styles.fabShadow, { bottom: ui(104) + insets.bottom }]}
          activeOpacity={0.85}
          onPress={() => router.push("/invites" as any)}
        >
          <Glass
            radius={26}
            tintColor={C.accentFill}
            borderColor={C.glassEdge}
          >
            <View style={styles.fabInner}>
              <Feather name="user-plus" size={22} color={C.onColor} />
            </View>
          </Glass>
        </TouchableOpacity>
      )}
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  whiteScreen: {
    flex: 1,
    backgroundColor: C.screen,
  },

  loader: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  container: {
    paddingHorizontal: 24,
    paddingTop: 8,
    // Запас снизу: панель вкладок теперь парит ПОВЕРХ экрана,
    // контент должен докручиваться выше неё.
    paddingBottom: 120,
    flexGrow: 1,
  },

  containerList: {
    paddingTop: 0,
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
    marginBottom: 16,
  },

  stickyBar: {
    paddingBottom: 8,
  },

  listHeader: {
    paddingHorizontal: 24,
    paddingTop: 4,
    paddingBottom: 10,
  },

  footerTekmet: {
    alignSelf: "center",
    marginTop: 26,
    marginBottom: 6,
  },

  searchRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  inputWrap: {
    flex: 1,
  },

  inputInner: {
    flexDirection: "row",
    alignItems: "center",
  },

  input: {
    flex: 1,
    height: 44,
    paddingHorizontal: 14,
    fontSize: 14.5,
    color: C.text,
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : {}),
  },

  clearButton: {
    paddingHorizontal: 12,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },

  searchButtonShadow: {
    marginLeft: 10,
    borderRadius: 16,
    shadowColor: C.shadowAccent,
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },

  searchButtonInner: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },

  modeRow: {
    flexDirection: "row",
    marginTop: 10,
    paddingBottom: 7,
  },

  modeTab: {
    flex: 1,
    alignItems: "center",
  },

  modeTabText: {
    fontSize: 14,
    color: C.textFaint,
  },

  modeTabTextActive: {
    color: C.title,
  },

  modeUnderline: {
    position: "absolute",
    left: 0,
    bottom: 0,
    width: 80,
    height: 2,
    borderRadius: 1,
    backgroundColor: C.tabUnderline,
  },

  card: {
    borderBottomWidth: 0.75,
    borderBottomColor: C.line18,
  },

  cardContent: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
  },

  userMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },

  avatar: {
    width: 66,
    height: 66,
    borderRadius: 20,
    marginRight: 14,
    backgroundColor: C.imageStub,
  },

  info: {
    flex: 1,
    minWidth: 0,
  },

  name: {
    fontSize: 16.5,
    fontWeight: "600",
    color: C.title,
  },

  age: {
    color: C.accent,
    fontSize: 13,
    marginTop: 2,
    fontWeight: "600",
  },

  profession: {
    color: C.textSoft,
    fontSize: 14,
    marginTop: 2,
  },

  location: {
    color: C.textHint,
    fontSize: 12.5,
    marginTop: 2,
  },

  favoriteButton: {
    padding: 12,
    marginLeft: 2,
  },

  emptyText: {
    textAlign: "center",
    marginTop: 24,
    color: C.textMuted,
    fontSize: 15,
  },

  // Обычное (не стеклянное) белое поле поиска — форма прежняя.
  inputPlain: {
    backgroundColor: C.fieldSolid,
    borderRadius: 16,
    borderWidth: 0.75,
    borderColor: C.line45,
    overflow: "hidden",
  },

  // Обычная зелёная кнопка-стрелка поиска.
  searchButtonPlain: {
    backgroundColor: C.accentFill,
    borderRadius: 16,
    overflow: "hidden",
  },

  supportButton: {
    alignSelf: "center",
    marginBottom: 6,
  },

  counterRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "center",
    gap: 8,
    marginTop: 18,
  },

  counterLabel: {
    fontFamily: "Philosopher_400Regular",
    fontSize: 16,
    color: C.caption,
  },

  counterValue: {
    fontFamily: "Philosopher_700Bold",
    fontSize: 24,
    color: C.title,
  },

  halfTop: {
    flex: 1,
    justifyContent: "flex-end",
  },

  halfBottom: {
    flex: 1,
  },

  supportInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 9,
    paddingHorizontal: 18,
  },

  supportText: {
    color: C.pinkText,
    fontSize: 14,
    fontWeight: "600",
  },

  // Мелкая строка-пояснение под кнопкой «Помочь проекту».
  supportHint: {
    alignSelf: "center",
    marginTop: 2,
    marginBottom: 4,
    fontSize: 11,
    color: C.pinkTextSoft,
    textAlign: "center",
    paddingHorizontal: 24,
  },

  // Кнопка-человечек (инвайты) — над капсулой вкладок, как «+» Стены:
  // при bottom: 26 она пряталась ПОД капсулой, поэтому её «давно не было».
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

  disabled: {
    opacity: 0.7,
  },

  // Веха 70: тихая подпись «без сети — показано сохранённое».
  workRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 3,
  },

  workText: { flex: 1, minWidth: 0, fontSize: 13, color: C.textSoft },

  maybeTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: C.textMuted,
    marginTop: 14,
    marginBottom: 10,
  },

  workBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 12,
    borderRadius: 16,
    backgroundColor: C.accentTint13,
  },

  workBannerText: {
    flex: 1,
    minWidth: 0,
    fontSize: 13.5,
    lineHeight: 19,
    color: C.title,
  },

  workBannerAdd: { fontSize: 14, fontWeight: "700", color: C.title },

  offlineNote: {
    fontSize: 12,
    color: C.textFaint,
    textAlign: "center",
    marginBottom: 10,
  },
});
