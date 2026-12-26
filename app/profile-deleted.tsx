import {
  Philosopher_400Regular,
  Philosopher_700Bold,
  useFonts,
} from "@expo-google-fonts/philosopher";
import { router, usePathname } from "expo-router";
import { useEffect, useRef } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { Glass, MingiBackground, Tekmet } from "../components/mingi";
import { subscribeToChanges } from "../services/liveService";
import { getMyProfile } from "../services/profileService";
import { signOutUser } from "../services/sessionService";

import { t, useLanguage } from "../services/i18nService";
import { useStackRoot } from "../lib/useStackRoot";
import { C } from "../lib/theme";
export default function ProfileDeletedScreen() {
  useStackRoot("all"); // «Назад» телефона — на рабочий стол
  const lang = useLanguage(); // перерисовка при смене языка
  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });

  // Где мы сейчас. Нужно перепроверке ниже: переброс разрешён, только
  // пока человек действительно стоит на этом экране.
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;

  // Если основатель восстановил профиль, человек не должен сидеть в
  // тупике до перезагрузки: слушаем живое обновление и на подстраховку
  // тихо проверяем статус раз в 7 секунд — и сразу уводим в приложение.
  useEffect(() => {
    let cancelled = false;
    let interval: ReturnType<typeof setInterval> | null = null;

    const checkRestored = async () => {
      try {
        // Человек уже ушёл с этого экрана — перепроверке молчать.
        // Страховка от «осиротевшего» таймера: даже если он выжил,
        // выбрасывать людей с других экранов он больше не может.
        if (cancelled || pathnameRef.current !== "/profile-deleted") {
          return;
        }

        const profile = await getMyProfile();

        if (!cancelled && profile && !profile.is_deleted) {
          // Срабатываем один раз — и сразу глушим себя навсегда.
          cancelled = true;
          if (interval) clearInterval(interval);
          router.replace("/(tabs)");
        }
      } catch (e) {
        console.log("Проверка восстановления профиля:", e);
      }
    };

    interval = setInterval(checkRestored, 7000);
    const unsubscribe = subscribeToChanges(
      "profile-deleted-screen",
      [{ table: "users" }],
      checkRestored,
    );

    checkRestored();

    return () => {
      cancelled = true;
      if (interval) clearInterval(interval);
      unsubscribe();
    };
  }, []);

  if (!fontsLoaded) {
    return <View style={styles.emptyBg} />;
  }

  const handleLogout = async () => {
    try {
      await signOutUser();
    } catch (e) {
      console.log("Не удалось выйти:", e);
    }

    router.replace("/welcome");
  };

  return (
    <MingiBackground idPrefix="del">
      <View style={styles.content}>
        <Text style={styles.title}>{t("deleted.title")}</Text>
        <Text style={styles.subtitle}>{t("common.brandCaps")}</Text>

        <Tekmet style={styles.tekmet} />

        <Text style={styles.text}>{t("deleted.text")}</Text>

        <Text style={styles.hint}>{t("common.errorHint")}</Text>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push("/contact-admin")}
          style={styles.primaryShadow}
        >
          <Glass
            radius={18}
            tintColor={C.accentFill}
            borderColor={C.glassEdge}
          >
            <View style={styles.buttonInner}>
              <Text style={styles.primaryButtonText}>{t("deleted.contactAdmin")}</Text>
            </View>
          </Glass>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleLogout}
          style={styles.secondaryWrap}
        >
          <Glass
            radius={18}
            tintColor={C.glass50}
            borderColor={C.line45}
            borderWidth={0.75}
          >
            <View style={styles.buttonInner}>
              <Text style={styles.secondaryButtonText}>{t("common.logout")}</Text>
            </View>
          </Glass>
        </TouchableOpacity>
      </View>
    </MingiBackground>
  );
}

const styles = StyleSheet.create({
  emptyBg: {
    flex: 1,
    backgroundColor: C.screenLive,
  },

  content: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 28,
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
    marginBottom: 18,
  },

  text: {
    fontSize: 15.5,
    lineHeight: 23,
    color: C.textSoft,
    textAlign: "center",
    marginBottom: 12,
  },

  hint: {
    fontSize: 14,
    lineHeight: 21,
    color: C.textMuted,
    textAlign: "center",
    marginBottom: 26,
  },

  primaryShadow: {
    borderRadius: 18,
    shadowColor: C.shadowAccent,
    shadowOpacity: 0.45,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },

  secondaryWrap: {
    marginTop: 12,
  },

  buttonInner: {
    paddingVertical: 15,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
  },

  primaryButtonText: {
    color: C.onColor,
    fontSize: 15.5,
    fontWeight: "600",
  },

  secondaryButtonText: {
    color: C.title,
    fontSize: 15.5,
    fontWeight: "600",
  },
});
