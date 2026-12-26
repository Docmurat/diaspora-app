import {
  Philosopher_400Regular,
  Philosopher_700Bold,
  useFonts,
} from "@expo-google-fonts/philosopher";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { Tekmet } from "../components/mingi";
import { C, barStyle } from "../lib/theme";

// Веха 73 (Google Play): публичная страница https://mingi-tau.ru/delete-account.
// Google требует ссылку, по которой человек может запросить удаление
// аккаунта и данных, даже не устанавливая приложение. Вход не нужен.
// Текст на ДВУХ языках сразу (ru + en): проверяющие Google читают по-английски.
// Сроки и «хэш почты» — строго как в политике (privacy.tsx, п. 6.2–6.3).

const EMAIL = "murat.kurdzhiev@yandex.ru";

export default function DeleteAccountScreen() {
  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });

  if (!fontsLoaded) {
    return <View style={styles.screen} />;
  }

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  const openMail = () => {
    Linking.openURL(
      `mailto:${EMAIL}?subject=${encodeURIComponent(
        "Удаление аккаунта / Account deletion",
      )}`,
    ).catch(() => {});
  };

  return (
    <View style={styles.screen}>
      <StatusBar style={barStyle} />

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          onPress={goBack}
          activeOpacity={0.8}
          style={styles.backLink}
        >
          <Text style={styles.backLinkText}>← Назад / Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Удаление аккаунта</Text>
        <Text style={styles.subtitle}>МИНГИ·ТАУ</Text>

        <Tekmet style={styles.tekmet} />

        {/* ---------- РУССКИЙ ---------- */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Способ 1. В приложении «Минги-Тау»
          </Text>
          <Text style={styles.text}>
            1. Откройте приложение и войдите в свой аккаунт.{"\n"}
            2. Нажмите на свой аватар вверху экрана.{"\n"}
            3. Откройте «Настройки».{"\n"}
            4. Нажмите «Удалить профиль», затем нажмите ещё раз для
            подтверждения.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Способ 2. По электронной почте</Text>
          <Text style={styles.text}>
            Если приложения у вас уже нет, напишите на адрес{" "}
            <Text style={styles.link} onPress={openMail}>
              {EMAIL}
            </Text>{" "}
            с темой «Удаление аккаунта». Отправьте письмо с той почты, на
            которую зарегистрирован аккаунт, и укажите имя и фамилию из
            профиля. Мы подтвердим удаление ответным письмом.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Что удаляется и когда</Text>
          <Text style={styles.text}>
            • Сразу после удаления профиль, сообщения и публикации перестают
            быть видны другим участникам.{"\n"}• В срок не более 30 дней
            уничтожаются все данные аккаунта: анкета (имя, телефон, почта, дата
            рождения, города, профессия, фото), личные сообщения, публикации,
            комментарии, фотографии и файлы.{"\n"}• Сохраняется только
            технический след — хэш адреса почты. По нему нельзя восстановить
            сам адрес; он нужен, чтобы не обходили блокировки модерации.
          </Text>
        </View>

        <View style={styles.divider} />

        {/* ---------- ENGLISH ---------- */}
        <Text style={styles.titleEn}>Account deletion</Text>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Option 1. In the Mingi-Tau app
          </Text>
          <Text style={styles.text}>
            1. Open the app and sign in to your account.{"\n"}
            2. Tap your avatar at the top of the screen.{"\n"}
            3. Open “Settings”.{"\n"}
            4. Tap “Delete profile”, then tap again to confirm.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Option 2. By email</Text>
          <Text style={styles.text}>
            If you no longer have the app, write to{" "}
            <Text style={styles.link} onPress={openMail}>
              {EMAIL}
            </Text>{" "}
            with the subject “Account deletion”. Send the email from the address
            your account is registered with and include the first and last name
            from your profile. We will confirm the deletion by reply.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>What is deleted and when</Text>
          <Text style={styles.text}>
            • Immediately after deletion, your profile, messages and posts are
            no longer visible to other members.{"\n"}• Within 30 days at most,
            all account data is destroyed: profile (name, phone, email, date of
            birth, cities, profession, photo), private messages, posts,
            comments, photos and files.{"\n"}• Only a technical trace is kept —
            a hash of the email address. It does not allow the address itself
            to be recovered; it is kept to prevent circumvention of moderation
            bans.
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => router.push("/privacy")}
          activeOpacity={0.8}
          style={styles.backButton}
        >
          <Text style={styles.backButtonText}>
            Политика конфиденциальности / Privacy Policy
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.screen,
  },

  container: {
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 40,
    flexGrow: 1,
  },

  backLink: {
    alignSelf: "flex-start",
    marginBottom: 12,
  },

  backLinkText: {
    fontSize: 15,
    color: C.textFaint,
  },

  title: {
    fontFamily: "Philosopher_700Bold",
    fontSize: 30,
    color: C.title,
    textAlign: "center",
  },

  titleEn: {
    fontFamily: "Philosopher_700Bold",
    fontSize: 26,
    color: C.title,
    textAlign: "center",
    marginBottom: 16,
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
    marginBottom: 20,
  },

  card: {
    backgroundColor: C.card,
    borderRadius: 18,
    borderWidth: 0.75,
    borderColor: C.line28,
    padding: 16,
    marginBottom: 10,
  },

  sectionTitle: {
    fontFamily: "Philosopher_700Bold",
    fontSize: 17,
    color: C.title,
    marginBottom: 8,
  },

  text: {
    fontSize: 14.5,
    lineHeight: 22,
    color: C.text,
  },

  link: {
    color: C.title,
    textDecorationLine: "underline",
  },

  divider: {
    height: 1,
    backgroundColor: C.line22,
    marginVertical: 22,
  },

  backButton: {
    marginTop: 16,
    alignSelf: "center",
  },

  backButtonText: {
    fontSize: 15,
    color: C.textFaint,
    textDecorationLine: "underline",
  },
});
