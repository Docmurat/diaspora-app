import {
  Philosopher_400Regular,
  Philosopher_700Bold,
  useFonts,
} from "@expo-google-fonts/philosopher";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { Tekmet } from "../../components/mingi";
import {
  getMyFavorites,
  removeFavoriteFromDb,
} from "../../services/favoritesService";
import { getAgeFromBirthDate } from "../../store/user";

import { t, useLanguage } from "../../services/i18nService";
import { C, barStyle } from "../../lib/theme";
import { defaultAvatar } from "../../lib/defaultAvatar";
import { HoloEdge } from "../../components/Shimmer";
export default function FavoritesScreen() {
  const lang = useLanguage(); // перерисовка при смене языка
  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });

  const [favorites, setFavorites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadFavorites = async () => {
    try {
      setLoading(true);
      const data = await getMyFavorites();
      setFavorites(data || []);
    } catch (e) {
      console.log("Ошибка загрузки избранного:", e);
      setFavorites([]);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadFavorites();
    }, []),
  );

  const handleRemove = async (favoriteUserId: string) => {
    try {
      await removeFavoriteFromDb(favoriteUserId);
      setFavorites((prev) =>
        prev.filter((item) => item.favorite_user?.id !== favoriteUserId),
      );
    } catch (e) {
      console.log("Ошибка удаления избранного:", e);
    }
  };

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

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>{t("fav.title")}</Text>
        <Text style={styles.subtitle}>{t("common.brandCaps")}</Text>

        <Tekmet style={styles.tekmet} />

        {favorites.length === 0 ? (
          <Text style={styles.emptyText}>{t("fav.empty")}</Text>
        ) : (
          favorites.map((item) => {
            const user = item.favorite_user;
            if (!user) return null;

            const fullName = `${user.first_name} ${user.last_name}`.trim();
            const age = user.birth_date
              ? getAgeFromBirthDate(user.birth_date)
              : "";

            return (
              <View key={item.id} style={styles.card}>
                <HoloEdge of={styles.card} />
                <View style={styles.cardContent}>
                  <TouchableOpacity
                    style={styles.userMain}
                    activeOpacity={0.85}
                    onPress={() =>
                      router.push({
                        pathname: "/user-profile",
                        params: {
                          id: user.id,
                          name: fullName,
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
                      })
                    }
                  >
                    <Image
                      source={
                        user.avatar_path
                          ? { uri: user.avatar_path }
                          : defaultAvatar
                      }
                      style={styles.avatar}
                    />

                    <View style={styles.info}>
                      <Text style={styles.name} numberOfLines={2}>
                        {fullName}
                      </Text>

                      {!!age && <Text style={styles.age}>{t("common.ageSuffix", { возраст: age })}</Text>}

                      <Text style={styles.profession}>
                        {user.profession || "—"}
                      </Text>

                      <Text style={styles.location}>
                        {user.city || "—"}
                        {user.country ? `, ${user.country}` : ""}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => handleRemove(user.id)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="close" size={16} color={C.textMuted} />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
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

  container: {
    paddingHorizontal: 20,
    paddingTop: 64,
    // Запас снизу под парящую панель вкладок.
    paddingBottom: 120,
    flexGrow: 1,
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
    marginBottom: 12,
  },

  card: {
    marginTop: 10,
    backgroundColor: C.card,
    borderRadius: 18,
    borderWidth: 0.75,
    borderColor: C.line28,
    overflow: "hidden",
  },

  cardContent: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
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
    fontFamily: "Philosopher_700Bold",
    fontSize: 17.5,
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

  removeButton: {
    padding: 8,
    marginLeft: 8,
    borderRadius: 12,
    backgroundColor: C.accentTint10,
  },

  emptyText: {
    textAlign: "center",
    marginTop: 20,
    color: C.textMuted,
    fontSize: 15,
    lineHeight: 22,
  },
});
