import {
  Philosopher_400Regular,
  Philosopher_700Bold,
  useFonts,
} from "@expo-google-fonts/philosopher";
import * as ImagePicker from "expo-image-picker";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { errorText } from "../services/errorService";
import AvatarCropModal, { prepareAvatarSource } from "../components/AvatarCrop";
import {
  formatHandle,
  normalizeHandle,
  tidyHandle,
  normalizePhone,
} from "../services/contactsService";
import {
  formCities,
  joinLocations,
  LocationFields,
  LocationPair,
  locationsValid,
  parseLocations,
} from "../components/locations";
import { Glass, Tekmet } from "../components/mingi";
import { supabase } from "../lib/supabase";
import { useSmartKeyboard } from "../lib/useSmartKeyboard";
import { t, tCategory, useLanguage } from "../services/i18nService";
import {
  DbUserProfile,
  getMyProfile,
  syncMyEmailFromAuth,
} from "../services/profileService";
import {
  isRemoteAvatar,
  removeAllUserAvatars,
  uploadAvatar,
} from "../services/storageService";
import {
  formatBirthDateForInput,
  formatBirthDateInput,
  normalizeBirthDate,
} from "../store/user";
import { missingFieldsText } from "../lib/missingFields";
import FormTitle from "../components/FormTitle";
import BioHint from "../components/BioHint";
import { profileProblem } from "../lib/profileRules";
import PrimaryButton from "../components/PrimaryButton";
import {
  cleanWorkplaces,
  WorkplaceFields,
  WorkplaceRow,
  workplacesForForm,
  workplacesProblem,
} from "../components/workplaces";
import GrowingInput from "../components/GrowingInput";
import { HELP_CATEGORIES as categories, STUDENT_CATEGORY } from "../services/helpService";
import { C, barStyle } from "../lib/theme";
import { defaultAvatar } from "../lib/defaultAvatar";

const LOCATION_LABELS = ["Страна", "Город"];

const glassInputProps = {
  radius: 16,
  tintColor: C.field,
  borderColor: C.line45,
  borderWidth: 0.75,
} as const;

export default function EditProfileScreen() {
  const lang = useLanguage(); // перерисовка при смене языка
  useSmartKeyboard(); // Веха 69: «умная клавиатура» включена на этом экране
  const insets = useSafeAreaInsets(); // «Назад» на одном уровне со всеми экранами
  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });

  const [user, setUser] = useState<DbUserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneVisible, setPhoneVisible] = useState(true);
  const [hasWhatsapp, setHasWhatsapp] = useState(false);
  const [birthDateInput, setBirthDateInput] = useState("");
  const [locations, setLocations] = useState<LocationPair[]>([
    { country: "", city: "" },
  ]);
  const [category, setCategory] = useState("");
  const [profession, setProfession] = useState("");
  const isStudent =
    category.trim().toLowerCase() === STUDENT_CATEGORY.toLowerCase();
  const [bio, setBio] = useState("");
  const [workplaces, setWorkplaces] = useState<WorkplaceRow[]>([]);
  const [telegram, setTelegram] = useState("");
  const [instagram, setInstagram] = useState("");
  const [extraInfo, setExtraInfo] = useState("");
  const [avatarUri, setAvatarUri] = useState("");
  const [avatarMarkedForRemoval, setAvatarMarkedForRemoval] = useState(false);
  const [error, setError] = useState("");
  const [showCategoryOptions, setShowCategoryOptions] = useState(false);
  const [saving, setSaving] = useState(false);

  const [cropVisible, setCropVisible] = useState(false);
  const [cropSource, setCropSource] = useState<{
    uri: string;
    width: number;
    height: number;
  } | null>(null);

  // Анкета возвращена модератором на доработку
  const needsRevision = (user as any)?.moderation_status === "needs_revision";

  const canEditNameDirectly =
    user?.role === "moderator" || user?.role === "owner" || needsRevision;

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      await syncMyEmailFromAuth();
      const profile = await getMyProfile();
      setUser(profile);

      if (profile) {
        setFirstName(profile.first_name || "");
        setLastName(profile.last_name || "");
        setEmail(profile.email || "");
        setPhone(profile.phone || "");
        setPhoneVisible(profile.phone_visible ?? true);
        setHasWhatsapp(profile.has_whatsapp ?? false);
        setBirthDateInput(formatBirthDateForInput(profile.birth_date || ""));
        setLocations(parseLocations(profile.country, profile.city));
        setWorkplaces(workplacesForForm((profile as any).workplaces, profile.city));
        setCategory(profile.category || "");
        setProfession(profile.profession || "");
        setBio(profile.bio || "");
        setTelegram(formatHandle(profile.telegram));
        setInstagram(formatHandle(profile.instagram));
        setExtraInfo(profile.extra_info || "");
        setAvatarUri(profile.avatar_path || "");
        setAvatarMarkedForRemoval(false);
      }
    } catch (e) {
      console.log("Ошибка загрузки профиля для редактирования:", e);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile]),
  );

  // Категория — только из списка (Веха 57, замечание владельца): поле не
  // редактируется руками, нажатие раскрывает полный список.
  const filteredCategories = categories;

  const categoryValid = useMemo(
    () =>
      categories.some(
        (item) => item.toLowerCase() === category.trim().toLowerCase(),
      ),
    [category],
  );

  // Имя проверяем, только когда его можно править прямо здесь.
  const ruleFields = {
    phone,
    locations,
    profession,
    bio,
    ...(canEditNameDirectly ? { firstName, lastName } : {}),
  };
  const formValid =
    !!email.trim() &&
    !!normalizeBirthDate(birthDateInput) &&
    locationsValid(locations) &&
    categoryValid &&
    !profileProblem(ruleFields);

  const handlePickImage = async () => {
    // Разрешение не нужно: системное окно выбора фото обходится без него.
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: false,
      quality: 0.9,
    });

    if (!result.canceled && result.assets?.length > 0) {
      const asset = result.assets[0];

      // Сразу уменьшаем фото, чтобы не держать в памяти тяжёлый оригинал
      const prepared = await prepareAvatarSource(
        asset.uri,
        asset.width || 0,
        asset.height || 0,
      );

      setCropSource(prepared);
      setCropVisible(true);
    }
  };

  const handleRemoveAvatar = () => {
    setAvatarMarkedForRemoval(true);
    setError("");
  };

  const handleSave = async () => {
    if (saving) return;

    const required = [
      { ok: !!email.trim(), labels: ["register.ph.email"] },
      { ok: !!phone.trim(), labels: ["register.ph.phone"] },
      { ok: !!birthDateInput.trim(), labels: ["register.ph.birthDate"] },
      { ok: locationsValid(locations), labels: LOCATION_LABELS },
      { ok: !!category.trim(), labels: ["register.ph.category"] },
      { ok: !!profession.trim(), labels: ["register.ph.profession"] },
      { ok: !!bio.trim(), labels: ["register.ph.bio"] },
    ];
    if (required.some((field) => !field.ok)) {
      setError(missingFieldsText(required));
      return;
    }

    if (canEditNameDirectly && (!firstName.trim() || !lastName.trim())) {
      setError(t("edit.error.emptyName"));
      return;
    }

    const problem = profileProblem(ruleFields);
    if (problem) {
      setError(problem);
      return;
    }

    const matchedCategory = categories.find(
      (item) => item.toLowerCase() === category.trim().toLowerCase(),
    );

    if (!matchedCategory) {
      setError(t("register.error.categoryFromList"));
      return;
    }

    const normalizedBirthDate = normalizeBirthDate(birthDateInput);
    if (!normalizedBirthDate) {
      setError(t("register.error.birthFormat"));
      return;
    }

    if (!user) {
      setError(t("pending.error.noProfile"));
      return;
    }

    const workProblem = workplacesProblem(workplaces, formCities(locations));
    if (workProblem) {
      setError(workProblem);
      return;
    }

    try {
      setSaving(true);
      setError("");

      let avatarToSave: string | null = avatarMarkedForRemoval
        ? null
        : avatarUri || null;

      if (avatarMarkedForRemoval) {
        await removeAllUserAvatars(user.id);
        avatarToSave = null;
      } else if (avatarUri && !isRemoteAvatar(avatarUri)) {
        await removeAllUserAvatars(user.id);
        const uploaded = await uploadAvatar(user.id, avatarUri);
        avatarToSave = uploaded.publicUrl;
      }

      const { error: updateError } = await supabase
        .from("users")
        .update({
          ...(canEditNameDirectly
            ? {
                first_name: firstName.trim(),
                last_name: lastName.trim(),
              }
            : {}),
          email,
          phone_visible: phoneVisible,
          has_whatsapp: hasWhatsapp,
          birth_date: normalizedBirthDate,
          country: joinLocations(locations).country,
          city: joinLocations(locations).city,
          workplaces: cleanWorkplaces(workplaces, formCities(locations)),
          category: matchedCategory,
          // Сменил сферу — подтверждение квалификации теряет силу
          // (Веха 57): иначе врач, ставший «юристом», получил бы доступ к
          // чужим скрытым материалам. Новое подтверждение — через запрос.
          ...(matchedCategory !== (user.category || "") &&
          (user as any).qualification_confirmed_at
            ? { qualification_confirmed_at: null, qualification_confirmed_by: null }
            : {}),
          profession,
          bio,
          telegram: normalizeHandle(telegram),
          instagram: normalizeHandle(instagram),
          extra_info: extraInfo || null,
          avatar_path: avatarToSave,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id)
        .select("id")
        .maybeSingle();

      if (updateError) {
        throw new Error(updateError.message);
      }

      // Телефон — в служебной таблице users_private (Веха 62).
      const { error: phoneError } = await supabase
        .from("users_private")
        .upsert({
          user_id: user.id,
          phone: normalizePhone(phone),
          updated_at: new Date().toISOString(),
        });

      if (phoneError) {
        throw new Error(phoneError.message);
      }

      if (needsRevision) {
        // Возвращаем на экран ожидания: там человек допишет сопроводительное
        // письмо (по желанию) и сам отправит анкету повторно.
        Alert.alert(
          t("edit.saved.title"),
          t("edit.saved.text"),
        );

        router.replace("/pending-approval");
        return;
      }

      router.back();
    } catch (e) {
      const msg =
        errorText(e, t("edit.error.save"));
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const displayedAvatarSource =
    avatarMarkedForRemoval || !avatarUri
      ? defaultAvatar
      : { uri: avatarUri };

  const showRemoveButton = !!avatarUri && !avatarMarkedForRemoval;

  if (!fontsLoaded || loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={C.accent} />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.screen}>
        <View style={styles.emptyContainer}>
          <Text style={styles.title}>{t("pending.error.noProfile")}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style={barStyle} />

      {/* Веха 69 «Клавиатура-2»: прокрутка сама следит за клавиатурой —
          активное поле видно целиком с рамкой; клавиатура НЕ прячется
          при прокрутке (как в регистрации), тап по пустому месту — прячет. */}
      <KeyboardAwareScrollView
          style={styles.keyboardWrap}
          bottomOffset={24}
          contentContainerStyle={[styles.container, { paddingTop: insets.top + 10 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {Platform.OS === "web" && (
            <TouchableOpacity
              onPress={() => router.back()}
              activeOpacity={0.8}
              style={styles.backLink}
            >
              <Text style={styles.backLinkText}>{t("common.backArrow")}</Text>
            </TouchableOpacity>
          )}

          <Text style={styles.title}>{t("edit.title")}</Text>
          <Text style={styles.subtitle}>{t("common.brandCaps")}</Text>

          <Tekmet style={styles.tekmet} />

          <Text style={styles.requiredHint}>{t("register.requiredHint")}</Text>

          <View style={styles.avatarWrapper}>
            <TouchableOpacity onPress={handlePickImage} activeOpacity={0.85}>
              <Image
                source={displayedAvatarSource}
                style={styles.avatarImage}
              />
              {!showRemoveButton && (
                <View style={styles.addPhotoBadge}>
                  <Text style={styles.addPhotoPlus}>+</Text>
                </View>
              )}
            </TouchableOpacity>

            {showRemoveButton && (
              <TouchableOpacity
                style={styles.removeAvatarButton}
                onPress={handleRemoveAvatar}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Text style={styles.removeAvatarText}>✕</Text>
              </TouchableOpacity>
            )}
          </View>

          <Text style={styles.avatarHint}>{t(showRemoveButton ? "edit.changePhoto" : "photo.tapToAdd")}</Text>

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <TextInput
              placeholder={canEditNameDirectly ? t("register.ph.firstName") : "Имя"}
              placeholderTextColor={C.placeholder}
              style={[styles.input, !canEditNameDirectly && styles.inputMuted]}
              value={firstName}
              onChangeText={(text) => {
                setFirstName(text);
                setError("");
              }}
              editable={canEditNameDirectly}
            />
          </Glass>

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <TextInput
              placeholder={canEditNameDirectly ? t("register.ph.lastName") : "Фамилия"}
              placeholderTextColor={C.placeholder}
              style={[styles.input, !canEditNameDirectly && styles.inputMuted]}
              value={lastName}
              onChangeText={(text) => {
                setLastName(text);
                setError("");
              }}
              editable={canEditNameDirectly}
            />
          </Glass>

          {!canEditNameDirectly && (
            <>
              <Text style={styles.hint}>{t("edit.nameHint")}</Text>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => router.push("/request-name-change")}
                style={styles.smallButtonWrap}
              >
                <Glass
                  radius={16}
                  tintColor={C.glass50}
                  borderColor={C.line45}
                  borderWidth={0.75}
                >
                  <View style={styles.smallButtonInner}>
                    <Text style={styles.smallButtonText}>{t("edit.requestChange")}</Text>
                  </View>
                </Glass>
              </TouchableOpacity>
            </>
          )}

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <TextInput
              placeholder={t("login.email")}
              placeholderTextColor={C.placeholder}
              style={[styles.input, styles.inputMuted]}
              value={email}
              editable={false}
            />
          </Glass>

          <Text style={styles.hint}>{t("edit.emailHint")}</Text>

          <View style={styles.smallButtonsRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => router.push("/change-email")}
              style={styles.smallButtonHalf}
            >
              <Glass
                radius={16}
                tintColor={C.glass50}
                borderColor={C.line45}
                borderWidth={0.75}
              >
                <View style={styles.smallButtonInner}>
                  <Text style={styles.smallButtonText}>{t("edit.changeEmail")}</Text>
                </View>
              </Glass>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => router.push("/change-password")}
              style={[styles.smallButtonHalf, styles.smallButtonHalfRight]}
            >
              <Glass
                radius={16}
                tintColor={C.glass50}
                borderColor={C.line45}
                borderWidth={0.75}
              >
                <View style={styles.smallButtonInner}>
                  <Text style={styles.smallButtonText}>{t("edit.changePassword")}</Text>
                </View>
              </Glass>
            </TouchableOpacity>
          </View>

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <TextInput
              placeholder={t("register.ph.phone")}
              placeholderTextColor={C.placeholder}
              style={styles.input}
              value={phone}
              onChangeText={(text) => {
                setPhone(text);
                setError("");
              }}
              keyboardType="phone-pad"
            />
          </Glass>

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <View style={styles.switchRow}>
              <View style={styles.switchTextWrap}>
                <Text style={styles.switchTitle}>{t("register.phoneVisible.title")}</Text>
                <Text style={styles.switchHint}>{t("register.phoneVisible.hint")}</Text>
              </View>
              <Switch
                value={phoneVisible}
                onValueChange={setPhoneVisible}
                trackColor={{ false: C.switchOff, true: C.switchOn }}
                thumbColor={phoneVisible ? C.switchThumbOn : C.switchThumbOff}
              />
            </View>
          </Glass>

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <View style={styles.switchRow}>
              <View style={styles.switchTextWrap}>
                <Text style={styles.switchTitle}>{t("register.whatsapp.title")}</Text>
                <Text style={styles.switchHint}>{t("register.whatsapp.hint")}</Text>
              </View>
              <Switch
                value={hasWhatsapp}
                onValueChange={setHasWhatsapp}
                trackColor={{ false: C.switchOff, true: C.switchOn }}
                thumbColor={hasWhatsapp ? C.switchThumbOn : C.switchThumbOff}
              />
            </View>
          </Glass>

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <TextInput
              placeholder={t("register.ph.birthDate")}
              placeholderTextColor={C.placeholder}
              style={styles.input}
              value={birthDateInput}
              onChangeText={(text) => {
                setBirthDateInput(formatBirthDateInput(text));
                setError("");
              }}
              keyboardType="number-pad"
            />
          </Glass>

          <LocationFields
            pairs={locations}
            onChange={(next) => {
              setLocations(next);
              setError("");
            }}
          />

          <FormTitle>{t("form.occupation")}</FormTitle>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => {
              setShowCategoryOptions((v) => !v);
              setError("");
            }}
          >
            <Glass {...glassInputProps} style={styles.inputWrap}>
              <View style={styles.selectRow}>
                <Text
                  style={[
                    styles.input,
                    styles.selectText,
                    !category && styles.selectPlaceholder,
                  ]}
                  numberOfLines={1}
                >
                  {category ? tCategory(category) : t("register.ph.category")}
                </Text>
                <Text style={styles.selectChevron}>
                  {showCategoryOptions ? "▴" : "▾"}
                </Text>
              </View>
            </Glass>
          </TouchableOpacity>

          {showCategoryOptions && filteredCategories.length > 0 && (
            <Glass {...glassInputProps} style={styles.optionsBox}>
              {filteredCategories.map((item, index) => (
                <TouchableOpacity
                  key={item}
                  style={[
                    styles.optionItem,
                    index === filteredCategories.length - 1 &&
                      styles.optionItemLast,
                  ]}
                  onPress={() => {
                    setCategory(item);
                    setShowCategoryOptions(false);
                    setError("");
                  }}
                >
                  <Text
                    style={[
                      styles.optionText,
                      item === category && styles.optionTextActive,
                    ]}
                  >
                    {item === category ? "✓ " : ""}
                    {tCategory(item)}
                  </Text>
                </TouchableOpacity>
              ))}
            </Glass>
          )}

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <TextInput
              placeholder={t(isStudent ? "register.ph.studentOf" : "register.ph.profession")}
              placeholderTextColor={C.placeholder}
              style={styles.input}
              value={profession}
              onChangeText={(text) => {
                setProfession(text);
                setError("");
              }}
            />
          </Glass>

          {/* Место работы — по желанию, до трёх (Веха 85). */}
          <WorkplaceFields
            student={isStudent}
            places={workplaces}
            onChange={(next) => {
              setWorkplaces(next);
              setError("");
            }}
            cities={formCities(locations)}
          />

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <GrowingInput
              placeholder={t("register.ph.bio")}
              placeholderTextColor={C.placeholder}
              style={[styles.input, styles.textArea]}
              value={bio}
              onChangeText={(text) => {
                setBio(text);
                setError("");
              }}
              multiline
            />
          </Glass>
          <BioHint value={bio} />

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <TextInput
              placeholder={t("register.ph.telegram")}
              placeholderTextColor={C.placeholder}
              style={styles.input}
              value={telegram}
              onChangeText={(text) => {
                setTelegram(text);
                setError("");
              }}
              // Ссылка, «@ник» или просто ник — оставляем только ник.
              onBlur={() => setTelegram(tidyHandle(telegram))}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </Glass>

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <TextInput
              placeholder={t("register.ph.instagram")}
              placeholderTextColor={C.placeholder}
              style={styles.input}
              value={instagram}
              onChangeText={(text) => {
                setInstagram(text);
                setError("");
              }}
              // Ссылка, «@ник» или просто ник — оставляем только ник.
              onBlur={() => setInstagram(tidyHandle(instagram))}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </Glass>

          <Glass {...glassInputProps} style={styles.inputWrap}>
            <GrowingInput
              placeholder={t("edit.ph.extra")}
              placeholderTextColor={C.placeholder}
              style={[styles.input, styles.textArea]}
              value={extraInfo}
              onChangeText={(text) => {
                setExtraInfo(text);
                setError("");
              }}
              multiline
            />
          </Glass>

          {!!error && <Text style={styles.error}>{error}</Text>}

          <View style={styles.buttonsRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => router.back()}
              style={styles.secondaryWrap}
            >
              <Glass
                radius={18}
                tintColor={C.glass50}
                borderColor={C.line45}
                borderWidth={0.75}
              >
                <View style={styles.buttonInner}>
                  <Text style={styles.secondaryButtonText}>{t("common.cancel")}</Text>
                </View>
              </Glass>
            </TouchableOpacity>

            <PrimaryButton
              onPress={handleSave}
              ready={formValid}
              busy={saving}
              style={[styles.primaryShadow, styles.primaryHalf]}
            >
              {saving ? t("edit.saving") : t("edit.save")}
            </PrimaryButton>
          </View>
      </KeyboardAwareScrollView>

      {cropSource && (
        <AvatarCropModal
          visible={cropVisible}
          uri={cropSource.uri}
          imageWidth={cropSource.width}
          imageHeight={cropSource.height}
          onCancel={() => setCropVisible(false)}
          onDone={(croppedUri) => {
            setAvatarUri(croppedUri);
            setAvatarMarkedForRemoval(false);
            setCropVisible(false);
            setError("");
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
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

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 28,
  },

  keyboardWrap: {
    flex: 1,
  },

  container: {
    paddingHorizontal: 28,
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
    marginBottom: 10,
  },

  requiredHint: {
    fontSize: 12.5,
    color: C.textFaint,
    textAlign: "center",
    marginBottom: 16,
  },

  avatarWrapper: {
    alignSelf: "center",
  },

  avatarImage: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 2,
    borderColor: C.glassEdge,
  },

  addPhotoBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: C.screen,
    backgroundColor: C.accentFill,
  },

  addPhotoPlus: {
    fontSize: 22,
    lineHeight: 26,
    fontWeight: "600",
    color: C.onColor,
  },

  removeAvatarButton: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: C.dangerFill,
    alignItems: "center",
    justifyContent: "center",
  },

  removeAvatarText: {
    color: C.onColor,
    fontSize: 14,
    lineHeight: 16,
  },

  avatarHint: {
    fontFamily: "Philosopher_400Regular",
    fontSize: 13.5,
    color: C.caption,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 20,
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

  inputMuted: {
    color: C.textHint,
  },

  textArea: {
    height: 110,
    paddingTop: 14,
    textAlignVertical: "top",
  },

  hint: {
    fontSize: 12.5,
    color: C.textFaint,
    marginBottom: 10,
    marginLeft: 4,
  },

  smallButtonWrap: {
    marginBottom: 12,
  },

  smallButtonsRow: {
    flexDirection: "row",
    marginBottom: 12,
  },

  smallButtonHalf: {
    flex: 1,
  },

  smallButtonHalfRight: {
    marginLeft: 8,
  },

  smallButtonInner: {
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  smallButtonText: {
    color: C.title,
    fontSize: 14,
    fontWeight: "600",
  },

  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },

  switchTextWrap: {
    flex: 1,
    paddingRight: 12,
  },

  switchTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: C.title,
    marginBottom: 4,
  },

  switchHint: {
    fontSize: 12,
    color: C.textMuted,
    lineHeight: 17,
  },

  selectRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  selectText: {
    flex: 1,
    lineHeight: 52,
    ...(Platform.OS === "android" ? { textAlignVertical: "center" as const } : {}),
  },

  selectPlaceholder: {
    color: C.textHint,
  },

  selectChevron: {
    fontSize: 14,
    color: C.caption,
    paddingRight: 14,
  },

  optionTextActive: {
    color: C.title,
    fontWeight: "600",
  },

  optionsBox: {
    marginTop: -4,
    marginBottom: 12,
  },

  optionItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 0.75,
    borderBottomColor: C.line20,
  },

  optionItemLast: {
    borderBottomWidth: 0,
  },

  optionText: {
    fontSize: 15,
    color: C.textSoft,
  },

  error: {
    color: C.dangerText,
    marginBottom: 12,
    fontSize: 14,
    textAlign: "center",
  },

  buttonsRow: {
    flexDirection: "row",
    marginTop: 8,
  },

  secondaryWrap: {
    flex: 1,
    marginRight: 8,
  },

  primaryShadow: {
    borderRadius: 18,
    shadowColor: C.shadowAccent,
    shadowOpacity: 0.45,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },

  primaryHalf: {
    flex: 1,
    marginLeft: 8,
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

  disabled: {
    opacity: 0.7,
  },
});
