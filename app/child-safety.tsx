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

// Веха 73 (Google Play): публичная страница https://mingi-tau.ru/child-safety —
// «Стандарты безопасности детей» (Child Safety Standards). Google требует её
// от всех приложений для общения: опубликованный запрет сексуального насилия
// над детьми и их эксплуатации (CSAE), способ пожаловаться в приложении,
// контакт ответственного. Вход не нужен. Текст сразу на ru + en.

const EMAIL = "murat.kurdzhiev@yandex.ru";

export default function ChildSafetyScreen() {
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
        "Безопасность детей / Child safety",
      )}`,
    ).catch(() => {});
  };

  const Mail = () => (
    <Text style={styles.link} onPress={openMail}>
      {EMAIL}
    </Text>
  );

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

        <Text style={styles.title}>Безопасность детей</Text>
        <Text style={styles.subtitle}>МИНГИ·ТАУ</Text>

        <Tekmet style={styles.tekmet} />

        {/* ---------- РУССКИЙ ---------- */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Нулевая терпимость</Text>
          <Text style={styles.text}>
            «Минги-Тау» — закрытое сообщество для пользователей от 16 лет. В
            сервисе строго запрещены сексуальное насилие над детьми и их
            эксплуатация в любой форме (CSAE), в том числе:{"\n"}• любые
            материалы с сексуальным насилием над несовершеннолетними (CSAM) —
            их публикация, пересылка, хранение, запрос или ссылки на них;
            {"\n"}• сексуализация несовершеннолетних в текстах, фото и
            сообщениях;{"\n"}• груминг — установление доверия с ребёнком ради
            сексуального контакта или эксплуатации;{"\n"}• склонение
            несовершеннолетних к общению сексуального характера, вымогательство
            интимных изображений (секстинг, секс-шантаж);{"\n"}• торговля
            детьми и любое содействие их эксплуатации.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Как сообщить о нарушении</Text>
          <Text style={styles.text}>
            Прямо в приложении: кнопка «Пожаловаться» в профиле участника, в
            личной переписке и в каждой публикации на стене помощи. Также можно написать администрации через раздел «Написать
            администрации» или на почту <Mail />.{"\n\n"}Жалобы о
            безопасности детей рассматриваются в первую очередь.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Что мы делаем</Text>
          <Text style={styles.text}>
            • Немедленно удаляем такие материалы и блокируем аккаунт нарушителя
            без права восстановления.{"\n"}• Сохраняем необходимые сведения и
            передаём их в правоохранительные органы в соответствии с
            законодательством Российской Федерации и страны пребывания
            пострадавшего.{"\n"}• Регистрация в сообществе возможна только по
            приглашению участника, каждая заявка проходит проверку
            модератором.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Контактное лицо</Text>
          <Text style={styles.text}>
            По вопросам безопасности детей в «Минги-Тау»: Мурат Курджиев,
            основатель сервиса, <Mail />.
          </Text>
        </View>

        <View style={styles.divider} />

        {/* ---------- ENGLISH ---------- */}
        <Text style={styles.titleEn}>Child Safety Standards</Text>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Zero tolerance</Text>
          <Text style={styles.text}>
            Mingi-Tau is a closed community for users aged 16 and over. Child
            sexual abuse and exploitation (CSAE) in any form is strictly
            prohibited, including:{"\n"}• any child sexual abuse material
            (CSAM) — posting, sharing, storing, requesting or linking to it;
            {"\n"}• sexualization of minors in text, photos or messages;
            {"\n"}• grooming — building trust with a child for the purpose of
            sexual contact or exploitation;{"\n"}• soliciting minors for
            sexual communication, sextortion or requesting intimate images;
            {"\n"}• child trafficking or facilitating the exploitation of
            children in any way.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>How to report</Text>
          <Text style={styles.text}>
            In the app: use the “Report” button on a member’s profile, in
            private chats, and on every post on the help wall. You
            can also contact the administration via “Write to administration”
            or by email at <Mail />.{"\n\n"}Reports about child safety are
            handled with top priority.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>What we do</Text>
          <Text style={styles.text}>
            • We immediately remove such content and permanently ban the
            offender’s account.{"\n"}• We preserve the necessary information
            and report it to law enforcement in accordance with the laws of the
            Russian Federation and of the victim’s country of residence.
            {"\n"}• Joining the community is possible only by invitation from
            a member, and every application is reviewed by a moderator.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Point of contact</Text>
          <Text style={styles.text}>
            For child safety questions regarding Mingi-Tau: Murat Kurdzhiev,
            founder, <Mail />.
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => router.push("/terms")}
          activeOpacity={0.8}
          style={styles.backButton}
        >
          <Text style={styles.backButtonText}>
            Пользовательское соглашение / Terms of Use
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
