import {
  Philosopher_400Regular,
  Philosopher_700Bold,
  useFonts,
} from "@expo-google-fonts/philosopher";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { errorText } from "../services/errorService";
import { Glass, MingiBackground, Tekmet } from "../components/mingi";
import { supabase } from "../lib/supabase";
import { getMyProfile } from "../services/profileService";
import { signOutUser } from "../services/sessionService";

import { t, useLanguage } from "../services/i18nService";
import { useSmartKeyboard } from "../lib/useSmartKeyboard";
import { getSessionUser } from "../lib/authFast";
import { describeUpdate, useAppUpdate } from "../lib/appUpdate";
import { useStackRoot } from "../lib/useStackRoot";
import GrowingInput from "../components/GrowingInput";
import { C } from "../lib/theme";
const glassCardProps = {
  radius: 18,
  tintColor: C.glass55,
  borderColor: C.line45,
  borderWidth: 0.75,
} as const;

const glassInputProps = {
  radius: 16,
  tintColor: C.glass85,
  borderColor: C.line45,
  borderWidth: 0.75,
} as const;

export default function PendingApprovalScreen() {
  useStackRoot("all"); // «Назад» телефона — на рабочий стол
  const lang = useLanguage(); // перерисовка при смене языка
  useSmartKeyboard(); // Веха 69: «умная клавиатура» включена на этом экране
  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });

  // Фото из анкеты не загрузилось — скажем об этом одной строкой.
  const { photo } = useLocalSearchParams<{ photo?: string }>();
  const { state: updateState, run: updateApp } = useAppUpdate();
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [sendingAgain, setSendingAgain] = useState(false);
  const [resubmitMessage, setResubmitMessage] = useState("");
  const [submitError, setSubmitError] = useState("");

  const loadData = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);

      const myProfile = await getMyProfile();
      setProfile(myProfile);

      if (!myProfile?.id) {
        setMessages([]);
        return;
      }

      const { data, error } = await supabase
        .from("moderation_messages")
        .select("*")
        .eq("request_type", "invite_request")
        .eq("request_id", myProfile.id)
        .order("created_at", { ascending: true });

      if (error) {
        throw new Error(error.message);
      }

      setMessages(data || []);
    } catch (e) {
      console.log("Ошибка загрузки pending approval:", e);
      setMessages([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Стоп-кран: после первого перехода внутрь приложения все проверки
  // этого экрана глохнут. Без него таймер продолжал гонять человека
  // по кругу «заставка — главный экран — заставка».
  const redirectedRef = useRef(false);

  const goInside = () => {
    if (redirectedRef.current) return;
    redirectedRef.current = true;
    router.replace("/splash");
  };

  // Живое обновление: решение модератора и его сообщения прилетают сами
  useEffect(() => {
    let alive = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const subscribe = async () => {
      const {
        data: { user },
      } = await getSessionUser();

      if (!user || !alive) return;

      channel = supabase
        // Имя канала уникальное на каждый заход на экран (капкан Вехи 29):
        // со статичным именем повторный вход ронял приложение.
        .channel(`pending-approval-${user.id}-${Date.now()}`)
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "users",
            filter: `id=eq.${user.id}`,
          },
          (payload) => {
            const fresh = payload.new as any;

            if (fresh?.moderation_status === "approved") {
              goInside();
              return;
            }

            loadData(true);
          },
        )
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "moderation_messages",
            filter: `request_id=eq.${user.id}`,
          },
          () => {
            loadData(true);
          },
        )
        .subscribe();
    };

    subscribe();

    return () => {
      alive = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, [loadData]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  // Текущий статус анкеты (для сравнения в автопроверке)
  const statusRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    statusRef.current = (profile as any)?.moderation_status;
  }, [profile]);

  // Автопроверка: экран сам замечает решение модератора без повторного входа
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        if (redirectedRef.current) {
          clearInterval(interval);
          return;
        }

        const fresh = await getMyProfile();
        if (!fresh) return;

        if (fresh.moderation_status === "approved") {
          clearInterval(interval);
          goInside();
          return;
        }

        if (fresh.moderation_status !== statusRef.current) {
          await loadData(true);
        }
      } catch (e) {
        console.log("Ошибка автопроверки статуса:", e);
      }
    }, 7000);

    return () => clearInterval(interval);
  }, [loadData]);

  const isNeedsRevision =
    (profile as any)?.moderation_status === "needs_revision";
  const isRejected = (profile as any)?.moderation_status === "rejected";

  const moderatorMessages = messages.filter(
    (msg) => msg.author_role === "moderator" || msg.author_role === "system",
  );

  const lastModeratorMessage =
    moderatorMessages.length > 0
      ? moderatorMessages[moderatorMessages.length - 1]
      : null;

  const lastMessage =
    messages.length > 0 ? messages[messages.length - 1] : null;

  // Повторная отправка видна по серверному флажку изменений (он взводится
  // при отправке и гаснет, когда модератор открывает карточку). Раньше
  // экран смотрел только на последнее сообщение — при отправке без
  // сопроводительного текста он «не замечал» отправку.
  const hasUserResubmittedAfterRevision =
    isNeedsRevision &&
    ((profile as any)?.moderator_has_unread_changes === true ||
      lastMessage?.author_role === "user");

  const showRevisionActions =
    isNeedsRevision && !hasUserResubmittedAfterRevision;

  const handleSubmitAgain = async () => {
    if (!profile?.id) {
      setSubmitError(t("pending.error.noProfile"));
      return;
    }

    try {
      setSendingAgain(true);
      setSubmitError("");

      // После доработки заявка остаётся закреплённой за своим модератором
      // (статус не меняется). После отклонения — подаётся заново: статус
      // «pending», карточка возвращается в «Новое» неназначенной, а
      // модераторам сам приходит триггер «Новая заявка на вступление».
      const updatePayload = isRejected
        ? {
            moderation_status: "pending",
            moderator_has_unread_changes: false,
            moderation_completed_by_name: null,
            moderation_completed_by: null,
            moderation_completed_at: null,
            moderation_assigned_to: null,
            moderation_assigned_name: null,
            moderation_taken_at: null,
            updated_at: new Date().toISOString(),
          }
        : {
            moderation_status: "needs_revision",
            moderator_has_unread_changes: true,
            updated_at: new Date().toISOString(),
          };

      const { error: updateError } = await supabase
        .from("users")
        .update(updatePayload)
        .eq("id", profile.id);

      if (updateError) {
        throw new Error(updateError.message);
      }

      const covering = resubmitMessage.trim();

      // След в хронологии остаётся всегда: либо сопроводительный текст
      // участника, либо автотекст — чтобы модератор, вернувшись в
      // карточку позже, видел, что произошло.
      const trailText =
        covering ||
        (isRejected
          ? "Заявка подана повторно после отклонения."
          : "Анкета отправлена повторно после исправлений.");

      {
        const { error: messageError } = await supabase
          .from("moderation_messages")
          .insert({
            request_type: "invite_request",
            request_id: profile.id, // ВАЖНОЕ 1
            author_user_id: profile.id,
            author_role: "user",
            message: trailText,
            read_by_user: true,
            read_by_moderator: false,
          });

        if (messageError) {
          throw new Error(messageError.message);
        }
      }

      setResubmitMessage("");
      // Экран сам переключится на «На рассмотрении»: loadData обновит
      // профиль, и серверный флажок изменений покажет отправку.
      await loadData();
    } catch (e) {
      const message =
        errorText(e, t("pending.error.resubmit"));
      setSubmitError(message);
    } finally {
      setSendingAgain(false);
    }
  };

  if (!fontsLoaded || loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={C.accent} />
      </View>
    );
  }

  return (
    <MingiBackground idPrefix="pa">
      {/* Веха 69 «Клавиатура-2»: прокрутка сама следит за клавиатурой —
          активное поле видно целиком с рамкой; клавиатура не прячется
          при прокрутке, тап по пустому месту — прячет. */}
      <KeyboardAwareScrollView
        bottomOffset={24}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>
          {isRejected
            ? t("pending.title.rejected")
            : showRevisionActions
              ? t("pending.title.revision")
              : t("pending.title.waiting")}
        </Text>
        <Text style={styles.subtitle}>{t("common.brandCaps")}</Text>

        <Tekmet style={styles.tekmet} />

        <Text style={styles.text}>
          {isRejected
            ? t("pending.text.rejected")
            : showRevisionActions
              ? t("pending.text.revision")
              : hasUserResubmittedAfterRevision
                ? t("pending.text.resubmitted")
                : t("pending.text.waiting")}
        </Text>

        {!isRejected && !showRevisionActions && (
          <Text style={styles.autoHint}>{t("pending.autoHint")}</Text>
        )}

        {photo === "failed" && !isRejected && !showRevisionActions && (
          <Text style={styles.autoHint}>{t("photo.failedLater")}</Text>
        )}

        {(showRevisionActions || isRejected) && lastModeratorMessage && (
          <Glass {...glassCardProps} style={styles.messageCard}>
            <View style={styles.messageInner}>
              <Text style={styles.messageAuthor}>
                {lastModeratorMessage.author_role === "moderator"
                  ? t("pending.moderatorMsg")
                  : t("pending.systemMsg")}
              </Text>
              <Text style={styles.messageText}>
                {lastModeratorMessage.message}
              </Text>
            </View>
          </Glass>
        )}

        {showRevisionActions || isRejected ? (
          <>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => router.push("/edit-profile")}
              style={styles.secondaryWrap}
            >
              <Glass
                radius={18}
                tintColor={C.glass50}
                borderColor={C.line45}
                borderWidth={0.75}
              >
                <View style={styles.buttonInner}>
                  <Text style={styles.secondaryButtonText}>{t("pending.fixProfile")}</Text>
                </View>
              </Glass>
            </TouchableOpacity>

            <Text style={styles.inputLabel}>{t("pending.msgLabel")}</Text>

            <Glass {...glassInputProps} style={styles.inputWrap}>
              <GrowingInput
                style={styles.textArea}
                value={resubmitMessage}
                onChangeText={setResubmitMessage}
                placeholder={
                  isRejected
                    ? t("pending.msgPh.rejected")
                    : t("pending.msgPh.revision")
                }
                placeholderTextColor={C.placeholder}
                multiline
                textAlignVertical="top"
              />
            </Glass>

            {!!submitError && (
              <Text style={styles.submitError}>{submitError}</Text>
            )}

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleSubmitAgain}
              disabled={sendingAgain}
              style={[styles.primaryShadow, sendingAgain && styles.disabled]}
            >
              <Glass
                radius={18}
                tintColor={C.accentFill}
                borderColor={C.glassEdge}
              >
                <View style={styles.buttonInner}>
                  <Text style={styles.primaryButtonText}>
                    {sendingAgain
                      ? t("common.sending")
                      : isRejected
                        ? t("pending.resubmit.rejected")
                        : t("pending.resubmit.revision")}
                  </Text>
                </View>
              </Glass>
            </TouchableOpacity>
          </>
        ) : (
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
                <Text style={styles.primaryButtonText}>{t("pending.contactAdmin")}</Text>
              </View>
            </Glass>
          </TouchableOpacity>
        )}

        {/* Человек ждёт проверки — самое время поставить свежую версию
            (28.12.2026). При доработке не показываем: перезапуск стёр бы
            набранное сообщение. */}
        {Platform.OS === "android" && !isRejected && !showRevisionActions && (
          <>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={updateApp}
              accessibilityRole="button"
              style={styles.updateWrap}
            >
              <Glass
                radius={18}
                tintColor={C.glass50}
                borderColor={C.line45}
                borderWidth={0.75}
              >
                <View style={styles.buttonInner}>
                  <Text style={styles.secondaryButtonText}>
                    {t("pending.update")}
                  </Text>
                </View>
              </Glass>
            </TouchableOpacity>
            <Text style={styles.updateHint}>
              {describeUpdate(updateState, lang)}
            </Text>
          </>
        )}

        <TouchableOpacity
          onPress={async () => {
            await signOutUser();
            router.replace("/welcome");
          }}
          activeOpacity={0.8}
        >
          <Text style={styles.link}>{t("common.logout")}</Text>
        </TouchableOpacity>
      </KeyboardAwareScrollView>
    </MingiBackground>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: C.screenLive,
  },

  container: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 28,
    paddingVertical: 48,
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
    color: C.textSoft,
    textAlign: "center",
    marginBottom: 8,
  },

  autoHint: {
    fontSize: 12.5,
    color: C.textFaint,
    textAlign: "center",
    marginBottom: 16,
  },

  messageCard: {
    marginTop: 12,
    marginBottom: 16,
  },

  messageInner: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },

  messageAuthor: {
    fontFamily: "Philosopher_400Regular",
    fontSize: 11.5,
    letterSpacing: 2,
    color: C.caption,
    marginBottom: 6,
  },

  messageText: {
    fontSize: 14.5,
    lineHeight: 21,
    color: C.text,
  },

  secondaryWrap: {
    marginTop: 8,
    marginBottom: 16,
  },

  updateWrap: {
    marginTop: 14,
  },

  updateHint: {
    fontSize: 12.5,
    lineHeight: 17,
    color: C.textFaint,
    textAlign: "center",
    marginTop: 8,
  },

  inputLabel: {
    fontFamily: "Philosopher_400Regular",
    fontSize: 14,
    color: C.caption,
    marginBottom: 8,
    marginLeft: 4,
  },

  inputWrap: {
    marginBottom: 12,
  },

  textArea: {
    minHeight: 110,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    fontSize: 15,
    color: C.text,
    textAlignVertical: "top",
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

  secondaryButtonText: {
    color: C.title,
    fontSize: 16,
    fontWeight: "600",
  },

  link: {
    color: C.textFaint,
    textAlign: "center",
    fontSize: 14,
    marginTop: 22,
    textDecorationLine: "underline",
  },

  submitError: {
    color: C.dangerText,
    fontSize: 14,
    textAlign: "center",
    marginBottom: 10,
  },

  disabled: {
    opacity: 0.7,
  },
});
