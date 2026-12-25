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
  getMyFavorites,
  removeFavoriteFromDb,
} from "../../services/favoritesService";
import { getMyProfile } from "../../services/profileService";
import {
  DirectoryUser,
  getApprovedUsers,
} from "../../services/userDirectoryService";
import { getAgeFromBirthDate } from "../../store/user";

import { readPeopleCache, savePeopleCache } from "../../lib/chatCache";
import { DEMO_USERS, amIDemo } from "../../lib/demoData";
import { useOfflineNote, useOnline } from "../../lib/offline";
import { useSmartKeyboard } from "../../lib/useSmartKeyboard";
import { t, useLanguage } from "../../services/i18nService";
import { usePullRefresh } from "../../lib/usePullRefresh";
import CachedImage from "../../components/CachedImage";

type PreparedUser = DirectoryUser & {
  fullName: string;
};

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
  const [users, setUsers] = useState<PreparedUser[]>([]);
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

  const loadUsers = useCallback(async () => {
    // Демо-аккаунт: вместо настоящих участников — придуманная витрина
    // (lib/demoData). Сервер и память телефона не трогаем.
    if (await amIDemo()) {
      setIsDemo(true);
      setUsers(
        DEMO_USERS.map((user) => ({
          ...user,
          fullName: `${user.first_name} ${user.last_name}`,
        })),
      );
      setTotal(DEMO_USERS.length);
      setFromCache(false);
      shownRef.current = true;
      setLoading(false);
      return;
    }

    try {
      // Первый показ: сразу — сохранённые на телефоне, потом свежие.
      if (!shownRef.current) {
        const cached = await readPeopleCache();
        if (cached && cached.users.length > 0) {
          setUsers(
            cached.users.map((user) => ({
              ...user,
              fullName: `${user.first_name} ${user.last_name}`,
            })),
          );
          setFavoriteIds(cached.favoriteIds);
          setTotal(cached.total);
          setFromCache(true);
          shownRef.current = true;
          setLoading(false);
        } else {
          setLoading(true);
        }
      }

      const [usersData, favoritesData, myProfile] = await Promise.all([
        getApprovedUsers(),
        getMyFavorites(),
        getMyProfile().catch(() => null),
      ]);

      setIsDemo(!!myProfile?.is_demo);

      const prepared: PreparedUser[] = usersData.map((user) => ({
        ...user,
        fullName: `${user.first_name} ${user.last_name}`,
      }));

      const favoriteUserIds = (favoritesData || []).map(
        (item: any) => item.favorite_user_id,
      );

      setUsers(prepared);
      setFavoriteIds(favoriteUserIds);
      setTotal(prepared.length);
      setFromCache(false);
      shownRef.current = true;
      savePeopleCache(usersData, favoriteUserIds);
    } catch (e) {
      console.log("Ошибка загрузки пользователей:", e);
      // Список уже на экране (свежий или из памяти) — не стираем его.
      if (!shownRef.current) {
        setUsers([]);
        setFavoriteIds([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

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

  // Что показываем в списке: сначала выбираем набор («Все» или «Мои»),
  // потом, если идёт поиск, отфильтровываем его по словам запроса.
  const visibleResults = useMemo(() => {
    const base =
      mode === "saved"
        ? users.filter((user) => favoriteIds.includes(user.id))
        : users;

    const cleanQuery = query.trim().toLowerCase();

    if (!isSearching || !cleanQuery) return base;

    const words = cleanQuery.split(/\s+/).filter(Boolean);

    return base.filter((user) => {
      const searchableText = [
        user.fullName,
        user.category || "",
        user.profession || "",
        user.city || "",
        user.country || "",
        user.bio || "",
      ]
        .join(" ")
        .toLowerCase();

      return words.every((word) => searchableText.includes(word));
    });
  }, [mode, users, favoriteIds, isSearching, query]);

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

  if (loading && !showList) {
    return (
      <MingiBackground idPrefix="pplload">
        <View style={styles.loader}>
          <ActivityIndicator size="large" color="#69B78D" />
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
          <View style={styles.inputInner}>
            <TextInput
              placeholder={t("people.searchPh")}
              placeholderTextColor="#8FA79A"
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
                <Ionicons name="close" size={18} color="#8FA79A" />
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
                <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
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
            tintColor="rgba(247,205,216,0.55)"
            borderColor="rgba(219,143,163,0.65)"
            borderWidth={1}
          >
            <View style={styles.supportInner}>
              <Ionicons name="heart-outline" size={16} color="#A85A72" />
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
            {!showList && users.length > 0 && (
              <View style={styles.counterRow}>
                <Text style={styles.counterLabel}>
                  {t("people.counterLabel")}
                </Text>
                <Text style={styles.counterValue}>{total || users.length}</Text>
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
          extraData={`${favoriteIds.join(",")}|${lang}`}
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
            offlineNote ? (
              <Text style={styles.offlineNote}>
                {lang === "en"
                  ? "Offline — showing saved members"
                  : "Без сети — показаны сохранённые участники"}
              </Text>
            ) : null
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              {mode === "saved" && !isSearching
                ? t("people.empty.saved")
                : t("people.empty.search")}
            </Text>
          }
          ListFooterComponent={<Tekmet style={styles.footerTekmet} />}
          renderItem={({ item: user }) => {
            const age = user.birth_date
              ? getAgeFromBirthDate(user.birth_date)
              : "";

            return (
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
                          : require("../../assets/default-avatar.png")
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
                      color="#69B78D"
                    />
                  </TouchableOpacity>
                </View>
              </View>
            );
          }}
        />
      )}

      {showList && !isDemo && (
        <TouchableOpacity
          style={[styles.fabShadow, { bottom: 104 + insets.bottom }]}
          activeOpacity={0.85}
          onPress={() => router.push("/invites" as any)}
        >
          <Glass
            radius={26}
            tintColor="rgba(105,183,141,0.92)"
            borderColor="rgba(255,255,255,0.85)"
          >
            <View style={styles.fabInner}>
              <Feather name="user-plus" size={22} color="#FFFFFF" />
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
    backgroundColor: "#FFFFFF",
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
    color: "#3F6B5B",
    textAlign: "center",
  },

  subtitle: {
    fontFamily: "Philosopher_400Regular",
    fontSize: 13.5,
    letterSpacing: 2.5,
    color: "#719686",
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
    color: "#2F4A3C",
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
    shadowColor: "#69B78D",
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
    color: "#96AC9E",
  },

  modeTabTextActive: {
    color: "#3F6B5B",
  },

  modeUnderline: {
    position: "absolute",
    left: 0,
    bottom: 0,
    width: 80,
    height: 2,
    borderRadius: 1,
    backgroundColor: "rgba(105,183,141,0.9)",
  },

  card: {
    borderBottomWidth: 0.75,
    borderBottomColor: "rgba(93,140,120,0.18)",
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
    backgroundColor: "#EAF4EE",
  },

  info: {
    flex: 1,
    minWidth: 0,
  },

  name: {
    fontSize: 16.5,
    fontWeight: "600",
    color: "#3F6B5B",
  },

  age: {
    color: "#69B78D",
    fontSize: 13,
    marginTop: 2,
    fontWeight: "600",
  },

  profession: {
    color: "#4E7364",
    fontSize: 14,
    marginTop: 2,
  },

  location: {
    color: "#8FA79A",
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
    color: "#7E988B",
    fontSize: 15,
  },

  // Обычное (не стеклянное) белое поле поиска — форма прежняя.
  inputPlain: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 0.75,
    borderColor: "rgba(93,140,120,0.45)",
    overflow: "hidden",
  },

  // Обычная зелёная кнопка-стрелка поиска.
  searchButtonPlain: {
    backgroundColor: "rgba(105,183,141,0.92)",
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
    color: "#719686",
  },

  counterValue: {
    fontFamily: "Philosopher_700Bold",
    fontSize: 24,
    color: "#3F6B5B",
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
    color: "#A85A72",
    fontSize: 14,
    fontWeight: "600",
  },

  // Мелкая строка-пояснение под кнопкой «Помочь проекту».
  supportHint: {
    alignSelf: "center",
    marginTop: 2,
    marginBottom: 4,
    fontSize: 11,
    color: "#BC93A2",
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
    shadowColor: "#69B78D",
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
  offlineNote: {
    fontSize: 12,
    color: "#96AC9E",
    textAlign: "center",
    marginBottom: 10,
  },
});
