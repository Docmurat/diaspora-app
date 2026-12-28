import {
  Philosopher_400Regular,
  Philosopher_700Bold,
  useFonts,
} from "@expo-google-fonts/philosopher";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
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
import { supabase } from "../lib/supabase";
import { subscribeToChanges } from "../services/liveService";
import { sendAppealMessage } from "../services/moderationService";
import { getMyProfile } from "../services/profileService";

import { t, useLanguage } from "../services/i18nService";
import { useSmartKeyboard } from "../lib/useSmartKeyboard";
import PrimaryButton from "../components/PrimaryButton";
import LinkedText from "../components/LinkedText";
import { FilesList, FilesPicker } from "../components/ModerationFiles";
import { copyText } from "../lib/copyText";
import type { PickedFile } from "../services/moderationFiles";
import GrowingInput from "../components/GrowingInput";
import { C, barStyle } from "../lib/theme";
const glassInputProps = {
  radius: 16,
  tintColor: C.field,
  borderColor: C.line45,
  borderWidth: 0.75,
} as const;

export default function ContactAdminScreen() {
  const lang = useLanguage(); // перерисовка при смене языка
  useSmartKeyboard(); // Веха 69: «умная клавиатура» включена на этом экране
  const insets = useSafeAreaInsets(); // «Назад» на одном уровне со всеми экранами
  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });

  const [profile, setProfile] = useState<any>(null);
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  // Открытое обращение обычного участника: если оно есть, экран
  // показывает переписку и дописывает сообщения в ту же карточку.
  const [appealId, setAppealId] = useState<string | null>(null);
  const [appealMessages, setAppealMessages] = useState<any[]>([]);
  const [threadReady, setThreadReady] = useState(false);
  // Пока анкета не загружена, мы не знаем, кто перед нами и есть ли у
  // него переписка, — экран показывает крутилку, а не форму (иначе
  // форма мигает и перескакивает на чат — заметный скачок).
  const [profileReady, setProfileReady] = useState(false);

  const scrollRef = useRef<ScrollView | null>(null);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await getMyProfile();
        setProfile(data);

        if (data?.phone) {
          setPhone(data.phone);
        }
      } catch (e) {
        console.log("Ошибка загрузки профиля:", e);
      } finally {
        setProfileReady(true);
      }
    };

    loadProfile();
  }, []);

  // Новичок, чья анкета ещё в очереди: его сообщение прикрепляется к
  // заявке на вступление — модератор увидит его прямо в карточке.
  // Все остальные (одобренные и т.д.) пишут через «Обращения»:
  // у них карточки в очереди нет, и старый путь терял их сообщения.
  const isPendingApplicant =
    profile?.moderation_status === "pending" ||
    profile?.moderation_status === "needs_revision";

  // Удалённый не видит приложения (только экран «профиль удалён»),
  // колокольчика и уведомлений у него нет — обещаем связь по телефону.
  const isDeletedUser = !!profile?.is_deleted;

  // Переписка положена только обычному участнику (не новичку в очереди
  // и не удалённому) — у них свои режимы, их не трогаем.
  const isRegularUser = !!profile?.id && !isPendingApplicant && !isDeletedUser;

  // Ищем открытое обращение и, если оно есть, грузим переписку.
  const loadThread = useCallback(async () => {
    // Анкета ещё грузится — рано: без неё экран принял бы человека за
    // «обычного без переписки» и показал форму, а потом перескочил на чат.
    if (!profileReady) return;

    if (!isRegularUser) {
      setThreadReady(true);
      return;
    }

    try {
      const { data: appeal, error: appealError } = await supabase
        .from("appeals")
        .select("id")
        .eq("user_id", profile.id)
        .eq("status", "open")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (appealError) throw new Error(appealError.message);

      if (!appeal?.id) {
        setAppealId(null);
        setAppealMessages([]);
        return;
      }

      const { data: msgs, error: msgsError } = await supabase
        .from("moderation_messages")
        .select("*")
        .eq("request_type", "appeal")
        .eq("request_id", appeal.id)
        .order("created_at", { ascending: true });

      if (msgsError) throw new Error(msgsError.message);

      setAppealId(appeal.id);
      setAppealMessages(msgs || []);
    } catch (e) {
      // Если переписку загрузить не вышло — молча падаем в обычную
      // форму: отправка всё равно доклеит сообщение в открытую карточку.
      console.log("Ошибка загрузки обращения:", e);
      setAppealId(null);
      setAppealMessages([]);
    } finally {
      setThreadReady(true);
    }
  }, [profileReady, isRegularUser, profile?.id]);

  useEffect(() => {
    loadThread();
  }, [loadThread]);

  // Живое обновление переписки: ответ модератора и закрытие обращения
  // прилетают сами. С Вехи 43 — через liveService (самолечение общее).
  // Закрытие обращения ловится тем же loadThread: закрытое обращение
  // в выборке открытых не находится, и экран сам возвращает форму.
  useEffect(() => {
    if (!appealId) return;

    const unsubscribe = subscribeToChanges(
      "contact-admin",
      [
        {
          table: "moderation_messages",
          filter: { column: "request_id", value: appealId },
        },
        { table: "appeals", filter: { column: "id", value: appealId } },
      ],
      () => {
        loadThread();
      },
    );

    return unsubscribe;
  }, [appealId, loadThread]);

  // Показ переписки: автопрокрутка к последнему сообщению.
  useEffect(() => {
    if (appealMessages.length === 0) return;

    const timer = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 120);

    return () => clearTimeout(timer);
  }, [appealMessages.length]);

  const hasOpenThread = isRegularUser && !!appealId;

  // В режиме переписки телефон уже был отправлен с первым сообщением —
  // второй раз его не требуем.
  const hasContent = !!message.trim() || files.length > 0;
  const formValid = hasOpenThread ? hasContent : !!phone.trim() && hasContent;

  const handleSend = async () => {
    if (!formValid) {
      setError(t("feedback.error.fill"));
      return;
    }

    if (!profile?.id) {
      setError(t("feedback.error.noUser"));
      return;
    }

    try {
      setSending(true);
      setError("");

      if (isPendingApplicant) {
        const finalMessage = [
          "Сообщение от пользователя в режиме ожидания.",
          `Телефон для связи: ${phone.trim()}`,
          "",
          message.trim(),
        ].join("\n");

        const { error: insertError } = await supabase
          .from("moderation_messages")
          .insert({
            request_type: "invite_request",
            request_id: profile.id, // ВАЖНОЕ 1: временно используем userId вместо invite_requests.id
            author_user_id: profile.id,
            author_role: "user",
            message: finalMessage,
            read_by_user: true,
            read_by_moderator: false,
          });

        if (insertError) {
          throw new Error(insertError.message);
        }

        const { error: updateError } = await supabase
          .from("users")
          .update({
            moderator_has_unread_changes: true,
            updated_at: new Date().toISOString(),
          })
          .eq("id", profile.id);

        if (updateError) {
          throw new Error(updateError.message);
        }

        setSuccess(true);
        setMessage("");
        return;
      }

      if (hasOpenThread) {
        // Продолжение открытой переписки: телефон не дублируем,
        // сообщение доклеится в ту же карточку.
        await sendAppealMessage(profile.id, message.trim(), files);
        setMessage("");
        setFiles([]);
        await loadThread();
        return;
      }

      const finalMessage = [
        `Телефон для связи: ${phone.trim()}`,
        "",
        message.trim(),
      ]
        .join("\n")
        .trim();

      await sendAppealMessage(profile.id, finalMessage, files);
      setFiles([]);

      setSuccess(true);
      setMessage("");
      // Обращение теперь существует — при возврате на экран
      // человек увидит переписку.
      loadThread();
    } catch (e) {
      const msg =
        errorText(e, t("feedback.error.send"));
      setError(msg);
      Alert.alert(t("common.error"), msg);
    } finally {
      setSending(false);
    }
  };

  const formatMessageDate = (dateString?: string | null) => {
    if (!dateString) return "";

    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleDateString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  if (!fontsLoaded) {
    return <View style={styles.screen} />;
  }

  if (!profileReady || !threadReady) {
    return (
      <View style={styles.screen}>
        <StatusBar style={barStyle} />
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="large" color={C.accent} />
        </View>
      </View>
    );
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
            {isPendingApplicant
              ? t("feedback.ok.pending")
              : isDeletedUser
                ? t("feedback.ok.blocked")
                : t("feedback.ok.default")}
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
                <Text style={styles.primaryButtonText}>{t("report.return")}</Text>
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

      {/* «Назад» сверху, на одном уровне со всеми экранами (Веха 65) */}
      {Platform.OS === "web" && (
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.8}
          style={[styles.backLink, { top: insets.top + 10 }]}
        >
          <Text style={styles.backLinkText}>{t("common.backArrow")}</Text>
        </TouchableOpacity>
      )}

      {/* Веха 69 «Клавиатура-2»: прокрутка сама следит за клавиатурой —
          блок стоит по центру свободного места над ней, рамки полей
          видны целиком, клавиатура не прячется при прокрутке, тап по
          пустому месту — прячет. */}
      <KeyboardAwareScrollView
          ref={scrollRef}
          style={styles.keyboardWrap}
          contentContainerStyle={styles.container}
          bottomOffset={24}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.title}>{t("feedback.title")}</Text>
          <Text style={styles.subtitle}>{t("common.brandCaps")}</Text>

          <Tekmet style={styles.tekmet} />

          <Text style={styles.text}>
            {isPendingApplicant
              ? t("feedback.desc.pending")
              : isDeletedUser
                ? t("feedback.desc.blocked")
                : hasOpenThread
                  ? t("feedback.desc.openCase")
                  : t("feedback.desc.default")}
          </Text>

          {hasOpenThread && (
            <View style={styles.threadWrap}>
              {appealMessages.map((msg) => {
                const isMine = msg.author_role === "user";

                return (
                  <View
                    key={msg.id}
                    style={[
                      styles.bubbleRow,
                      isMine ? styles.bubbleRowMine : styles.bubbleRowTheirs,
                    ]}
                  >
                    <Pressable
                      delayLongPress={300}
                      onLongPress={() => copyText(msg.message)}
                      style={[
                        styles.bubble,
                        isMine ? styles.bubbleMine : styles.bubbleTheirs,
                      ]}
                    >
                      <Text style={styles.bubbleAuthor}>
                        {isMine ? t("feedback.you") : t("feedback.admin")}
                        {"  ·  "}
                        {formatMessageDate(msg.created_at)}
                      </Text>
                      <LinkedText text={msg.message} style={styles.bubbleText} />
                      <FilesList files={msg.attachments} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}

          {!hasOpenThread && threadReady && (
            <>
              <Glass {...glassInputProps} style={styles.inputWrap}>
                <TextInput
                  style={styles.input}
                  value={phone}
                  onChangeText={(text) => {
                    setPhone(text);
                    setError("");
                  }}
                  placeholder={t("feedback.phonePh")}
                  placeholderTextColor={C.placeholder}
                  keyboardType="phone-pad"
                />
              </Glass>

              <Text style={styles.hint}>{t("feedback.phoneHint")}</Text>
            </>
          )}

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <GrowingInput
              style={[styles.input, styles.textArea]}
              value={message}
              onChangeText={(text) => {
                setMessage(text);
                setError("");
              }}
              placeholder={
                hasOpenThread
                  ? t("feedback.msgPh.pending")
                  : t("feedback.msgPh.default")
              }
              placeholderTextColor={C.placeholder}
              multiline
              textAlignVertical="top"
            />
          </Glass>

          {/* Вложения идут в обращения; у новичка в очереди сообщение
              уходит в заявку — там их пока нет. */}
          {!isPendingApplicant && (
            <FilesPicker files={files} onChange={setFiles} disabled={sending} />
          )}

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

  loaderWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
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

  threadWrap: {
    marginBottom: 16,
  },

  bubbleRow: {
    flexDirection: "row",
    marginBottom: 10,
  },

  bubbleRowMine: {
    justifyContent: "flex-end",
  },

  bubbleRowTheirs: {
    justifyContent: "flex-start",
  },

  bubble: {
    maxWidth: "86%",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 0.75,
  },

  bubbleMine: {
    backgroundColor: C.accentTint16,
    borderColor: C.line35,
    borderBottomRightRadius: 6,
  },

  bubbleTheirs: {
    backgroundColor: C.bubbleTheirsSoft,
    borderColor: C.line45,
    borderBottomLeftRadius: 6,
  },

  bubbleAuthor: {
    fontSize: 11.5,
    color: C.caption,
    marginBottom: 4,
  },

  bubbleText: {
    fontSize: 14.5,
    lineHeight: 21,
    color: C.text,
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

  hint: {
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
