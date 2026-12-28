// «Предложить мероприятие» (Веха 74, Афиша). Участник пишет
// администрации о событии для раздела «Афиша». Механика — та же, что у
// «Предложить ресурс» (Веха 71): готовый конвейер «Обращения»
// (карточка в модерации, уведомление основателю и модераторам, ответ
// участнику в колокольчик). Добавляет карточку в афишу модератор.
//
// Строки экрана — INLINE по lang (ru/en); карачаевский пока не дан —
// показывается русский (перевод — на проверку владельцу).

import {
  Philosopher_400Regular,
  Philosopher_700Bold,
  useFonts,
} from "@expo-google-fonts/philosopher";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import {
  Alert,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { errorText } from "../services/errorService";
import { Glass, Tekmet } from "../components/mingi";
import { amIDemo } from "../lib/demoData";
import { t, useLanguage } from "../services/i18nService";
import {
  EVENT_CITY_MAX,
  EVENT_PLACE_MAX,
  EVENT_TITLE_MAX,
  formatTimeInput,
  parseDateInput,
  suggestEvent,
} from "../services/eventsService";
import { formatBirthDateInput } from "../store/user";
import { normalizeUrl } from "../services/resourcesService";
import PrimaryButton from "../components/PrimaryButton";
import { FilesPicker } from "../components/ModerationFiles";
import type { PickedFile } from "../services/moderationFiles";
import GrowingInput from "../components/GrowingInput";
import { C, barStyle } from "../lib/theme";

const glassInputProps = {
  radius: 16,
  tintColor: C.field,
  borderColor: C.line45,
  borderWidth: 0.75,
} as const;

export default function SuggestEventScreen() {
  const lang = useLanguage(); // перерисовка при смене языка
  const insets = useSafeAreaInsets(); // «Назад» на одном уровне со всеми экранами
  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });

  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [city, setCity] = useState("");
  const [place, setPlace] = useState("");
  const [url, setUrl] = useState("");
  const [comment, setComment] = useState("");
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [isDemo, setIsDemo] = useState(false);

  const L = (ru: string, en: string, kb?: string) =>
    lang === "en" ? en : lang === "kb" && kb ? kb : ru;

  useEffect(() => {
    amIDemo().then(setIsDemo);
  }, []);

  const formValid =
    !!title.trim() && !!date.trim() && !!city.trim() && !!comment.trim();

  const handleSend = async () => {
    if (isDemo) {
      setError(
        L(
          "В демо-режиме отправка отключена",
          "Sending is disabled in demo mode",
        ),
      );
      return;
    }

    if (!formValid) {
      setError(t("feedback.error.fill"));
      return;
    }

    if (!parseDateInput(date)) {
      setError(
        L(
          "Проверьте дату: нужна в виде ДД.ММ.ГГГГ",
          "Check the date: use DD.MM.YYYY",
        ),
      );
      return;
    }

    if (url.trim() && !normalizeUrl(url)) {
      setError(
        L(
          "Проверьте ссылку: нужен адрес сайта, например site.ru",
          "Check the link: a website address is needed, e.g. site.com",
          "Ссылкагъа къарагъыз: сайтны адреси керекди, сёз ючюн site.ru",
        ),
      );
      return;
    }

    try {
      setSending(true);
      setError("");

      await suggestEvent({
        title,
        date: time.trim() ? `${date}, ${time}` : date,
        city,
        place,
        url,
        comment,
        files,
      });

      setSuccess(true);
    } catch (e) {
      const msg = errorText(e, t("feedback.error.send"));
      setError(msg);
      Alert.alert(t("common.error"), msg);
    } finally {
      setSending(false);
    }
  };

  if (!fontsLoaded) {
    return <View style={styles.screen} />;
  }

  if (success) {
    return (
      <View style={styles.screen}>
        <StatusBar style={barStyle} />

        <View style={styles.successContent}>
          <Text style={styles.title}>{t("feedback.sent.title")}</Text>
          <Text style={styles.subtitle}>{t("common.brandCaps")}</Text>

          <Tekmet style={styles.tekmet} />

          <Text style={styles.text}>
            {L(
              "Спасибо! Модератор рассмотрит мероприятие и добавит его в афишу. Ответ придёт в уведомления.",
              "Thank you! A moderator will review the event and add it to the listings. The reply will arrive in your notifications.",
            )}
          </Text>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.back()}
            style={styles.primaryShadow}
          >
            <Glass
              radius={18}
              tintColor={C.accentFill}
              borderColor={C.glassEdge}
            >
              <View style={styles.buttonInner}>
                <Text style={styles.primaryButtonText}>
                  {t("report.return")}
                </Text>
              </View>
            </Glass>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style={barStyle} />

      {/* «Назад» сверху, на одном уровне со всеми экранами (Веха 65);
          в приложении скрыта — там системная кнопка (Веха 66). */}
      {Platform.OS === "web" && (
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.8}
          style={[styles.backLink, { top: insets.top + 10 }]}
        >
          <Text style={styles.backLinkText}>{t("common.backArrow")}</Text>
        </TouchableOpacity>
      )}

      {/* Образец Вехи 69: центрированная форма, прокрутка сама следит
          за клавиатурой, тап по пустому месту её прячет. */}
      <KeyboardAwareScrollView
        style={styles.keyboardWrap}
        contentContainerStyle={styles.container}
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>
          {L("Предложить мероприятие", "Suggest an event")}
        </Text>
        <Text style={styles.subtitle}>{t("common.brandCaps")}</Text>

        <Tekmet style={styles.tekmet} />

        <Text style={styles.text}>
          {L(
            "Знаете о встрече, концерте, празднике или другом событии для наших людей? Расскажите — модератор проверит и добавит в афишу.",
            "Know of a gathering, concert, celebration or other event for our people? Tell us — a moderator will check it and add it to the listings.",
          )}
        </Text>

        <Glass {...glassInputProps} style={styles.inputWrap}>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={(text) => {
              setTitle(text);
              setError("");
            }}
            placeholder={L("Название *", "Name *", "Аты *")}
            placeholderTextColor={C.placeholder}
            maxLength={EVENT_TITLE_MAX}
          />
        </Glass>

        {/* Дата и время — с той же маской, что дата рождения в анкете:
            цифры в любом виде → «ДД.ММ.ГГГГ» и «ЧЧ:ММ». */}
        <View style={styles.row}>
          <Glass {...glassInputProps} style={{ ...styles.inputWrap, flex: 3 }}>
            <TextInput
              style={styles.input}
              value={date}
              onChangeText={(text) => {
                setDate(formatBirthDateInput(text));
                setError("");
              }}
              placeholder={L("Дата * ДД.ММ.ГГГГ", "Date * DD.MM.YYYY")}
              placeholderTextColor={C.placeholder}
              keyboardType="number-pad"
              maxLength={10}
            />
          </Glass>

          <Glass {...glassInputProps} style={{ ...styles.inputWrap, flex: 2 }}>
            <TextInput
              style={styles.input}
              value={time}
              onChangeText={(text) => {
                setTime(formatTimeInput(text));
                setError("");
              }}
              placeholder={L("Время ЧЧ:ММ", "Time HH:MM")}
              placeholderTextColor={C.placeholder}
              keyboardType="number-pad"
              maxLength={5}
            />
          </Glass>
        </View>

        <Glass {...glassInputProps} style={styles.inputWrap}>
          <TextInput
            style={styles.input}
            value={city}
            onChangeText={(text) => {
              setCity(text);
              setError("");
            }}
            placeholder={L("Город и страна *", "City and country *")}
            placeholderTextColor={C.placeholder}
            maxLength={EVENT_CITY_MAX * 2}
          />
        </Glass>

        <Glass {...glassInputProps} style={styles.inputWrap}>
          <TextInput
            style={styles.input}
            value={place}
            onChangeText={(text) => {
              setPlace(text);
              setError("");
            }}
            placeholder={L("Место: зал, кафе, адрес", "Venue: hall, café, address")}
            placeholderTextColor={C.placeholder}
            maxLength={EVENT_PLACE_MAX}
          />
        </Glass>

        <Glass {...glassInputProps} style={styles.inputWrap}>
          <TextInput
            style={styles.input}
            value={url}
            onChangeText={(text) => {
              setUrl(text);
              setError("");
            }}
            placeholder={L(
              "Ссылка: билеты, подробности (если есть)",
              "Link: tickets, details (if any)",
            )}
            placeholderTextColor={C.placeholder}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />
        </Glass>

        <Glass {...glassInputProps} style={styles.inputWrap}>
          <GrowingInput
            style={[styles.input, styles.textArea]}
            value={comment}
            onChangeText={(text) => {
              setComment(text);
              setError("");
            }}
            placeholder={L(
              "Описание: что за мероприятие, для кого *",
              "Description: what the event is, who it is for *",
            )}
            placeholderTextColor={C.placeholder}
            multiline
            textAlignVertical="top"
            maxLength={1000}
          />
        </Glass>

        {/* Логотип, афиша, документ — по желанию (Веха 83). */}
        <FilesPicker files={files} onChange={setFiles} disabled={sending} />

        <Text style={styles.requiredHint}>{t("register.requiredHint")}</Text>

        {!!error && <Text style={styles.error}>{error}</Text>}

        <PrimaryButton
          onPress={handleSend}
          ready={formValid}
          busy={sending}
          style={styles.primaryShadow}
        >
          {sending ? t("common.sending") : t("feedback.submit")}
        </PrimaryButton>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  backLink: {
    position: "absolute",
    left: 20,
    zIndex: 10,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  backLinkText: {
    fontSize: 15,
    color: C.textFaint,
  },

  screen: {
    flex: 1,
    backgroundColor: C.screen,
  },

  keyboardWrap: {
    flex: 1,
  },

  container: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 28,
    paddingVertical: 48,
  },

  successContent: {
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
    fontSize: 14.5,
    lineHeight: 22,
    color: C.textMuted,
    textAlign: "center",
    marginBottom: 20,
  },

  row: {
    flexDirection: "row",
    gap: 10,
  },

  inputWrap: {
    marginBottom: 12,
  },

  input: {
    height: 52,
    paddingHorizontal: 16,
    fontSize: 15.5,
    color: C.text,
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : {}),
  },

  textArea: {
    height: 120,
    paddingTop: 14,
    paddingBottom: 14,
    textAlignVertical: "top",
  },

  requiredHint: {
    fontSize: 12.5,
    color: C.textFaint,
    marginBottom: 12,
    marginLeft: 4,
  },

  error: {
    color: C.dangerText,
    marginBottom: 12,
    fontSize: 14,
    textAlign: "center",
  },

  primaryShadow: {
    marginTop: 8,
    borderRadius: 18,
    shadowColor: C.shadowAccent,
    shadowOpacity: 0.45,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },

  buttonInner: {
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
  },

  primaryButtonText: {
    color: C.onColor,
    fontSize: 16,
    fontWeight: "600",
  },

  disabled: {
    opacity: 0.7,
  },
});
