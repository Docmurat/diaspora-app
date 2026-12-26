import {
  Philosopher_400Regular,
  Philosopher_700Bold,
  useFonts,
} from "@expo-google-fonts/philosopher";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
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

import AvatarCropModal, {
  prepareAvatarSource,
} from "../components/AvatarCrop";
import {
  formCities,
  joinLocations,
  LocationFields,
  LocationPair,
  locationsValid,
  parseLocations,
} from "../components/locations";
import FormTitle from "../components/FormTitle";
import { Tekmet } from "../components/mingi";
import { supabase } from "../lib/supabase";
import { useSmartKeyboard } from "../lib/useSmartKeyboard";
import {
  formatHandle,
  normalizeHandle,
  tidyHandle,
  normalizePhone,
} from "../services/contactsService";
import {
  isRemoteAvatar,
  removeAllUserAvatars,
  uploadAvatar,
} from "../services/storageService";
import { formatBirthDateForInput, normalizeBirthDate } from "../store/user";
import {
  cleanWorkplaces,
  WorkplaceFields,
  WorkplaceRow,
  workplacesForForm,
  workplacesProblem,
} from "../components/workplaces";
import GrowingInput from "../components/GrowingInput";
import { C, barStyle } from "../lib/theme";
import { defaultAvatar } from "../lib/defaultAvatar";

const categories = [
  "Медицина",
  "Юриспруденция",
  "Образование",
  "IT и технологии",
  "Бизнес и финансы",
  "Строительство и недвижимость",
  "Логистика и транспорт",
  "Услуги и сервис",
  "Маркетинг и медиа",
  "Дизайн и творчество",
  "Государственная служба",
  "Наука и исследования",
  "Спорт и здоровье",
  "Дом и быт",
  "Другое",
];

const webNoOutline =
  Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : {};

export default function ModerationEditProfileScreen() {
  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });

  useSmartKeyboard(); // Веха 69: «умная клавиатура» включена на этом экране

  const params = useLocalSearchParams();
  const userId = String(params.userId || "");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showCategoryOptions, setShowCategoryOptions] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneVisible, setPhoneVisible] = useState(true);
  const [hasWhatsapp, setHasWhatsapp] = useState(false);
  const [birthDateInput, setBirthDateInput] = useState("");
  const [locations, setLocations] = useState<LocationPair[]>([
    { country: "", city: "" },
  ]);
  const [category, setCategory] = useState("");
  const [profession, setProfession] = useState("");
  const [bio, setBio] = useState("");
  const [workplaces, setWorkplaces] = useState<WorkplaceRow[]>([]);
  const [telegram, setTelegram] = useState("");
  const [instagram, setInstagram] = useState("");
  const [extraInfo, setExtraInfo] = useState("");
  const [avatarUri, setAvatarUri] = useState("");
  const [avatarMarkedForRemoval, setAvatarMarkedForRemoval] = useState(false);
  const [cropSource, setCropSource] = useState<{
    uri: string;
    width: number;
    height: number;
  } | null>(null);
  const [cropVisible, setCropVisible] = useState(false);

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const { data, error } = await supabase
        .from("users")
        .select("*, users_private(phone)")
        .eq("id", userId)
        .single();

      if (error) {
        throw new Error(error.message || "Не удалось загрузить профиль");
      }

      setFirstName(data.first_name || "");
      setLastName(data.last_name || "");
      setPhone((data as any).users_private?.phone || "");
      setPhoneVisible(data.phone_visible ?? true);
      setHasWhatsapp(data.has_whatsapp ?? false);
      setBirthDateInput(formatBirthDateForInput(data.birth_date || ""));
      setLocations(parseLocations(data.country, data.city));
      setWorkplaces(workplacesForForm((data as any).workplaces, data.city));
      setCategory(data.category || "");
      setProfession(data.profession || "");
      setBio(data.bio || "");
      setTelegram(formatHandle(data.telegram));
      setInstagram(formatHandle(data.instagram));
      setExtraInfo(data.extra_info || "");
      setAvatarUri(data.avatar_path || "");
      setAvatarMarkedForRemoval(false);
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Не удалось загрузить профиль";
      Alert.alert("Ошибка", message);
      router.back();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userId) {
      loadProfile();
    } else {
      setLoading(false);
      Alert.alert("Ошибка", "Не передан userId");
      router.back();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const handlePickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      setError("Нужно разрешение на доступ к галерее.");
      return;
    }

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

  const formValid =
    !!firstName.trim() &&
    !!lastName.trim() &&
    !!phone.trim() &&
    !!birthDateInput.trim() &&
    locationsValid(locations) &&
    !!category.trim() &&
    !!profession.trim() &&
    !!bio.trim();

  const handleSave = async () => {
    if (!formValid) {
      setError("Заполните все обязательные поля");
      return;
    }

    const normalizedBirthDate = normalizeBirthDate(birthDateInput);
    if (!normalizedBirthDate) {
      setError("Дата рождения должна быть в формате ДД.ММ.ГГГГ");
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
        await removeAllUserAvatars(userId).catch(() => {});
        avatarToSave = null;
      } else if (avatarUri && !isRemoteAvatar(avatarUri)) {
        await removeAllUserAvatars(userId);
        const uploaded = await uploadAvatar(userId, avatarUri);
        avatarToSave = uploaded.publicUrl;
      }

      const { error: updateError } = await supabase
        .from("users")
        .update({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          phone_visible: phoneVisible,
          has_whatsapp: hasWhatsapp,
          birth_date: normalizedBirthDate,
          country: joinLocations(locations).country,
          city: joinLocations(locations).city,
          workplaces: cleanWorkplaces(workplaces, formCities(locations)),
          category: category.trim(),
          profession: profession.trim(),
          bio: bio.trim(),
          telegram: normalizeHandle(telegram),
          instagram: normalizeHandle(instagram),
          extra_info: extraInfo.trim() || null,
          avatar_path: avatarToSave,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);

      if (updateError) {
        throw new Error(updateError.message || "Не удалось сохранить профиль");
      }

      // Телефон — в служебной таблице users_private (Веха 62);
      // модератору запись разрешена правилом «или admin».
      const { error: phoneError } = await supabase
        .from("users_private")
        .upsert({
          user_id: userId,
          phone: normalizePhone(phone),
          updated_at: new Date().toISOString(),
        });

      if (phoneError) {
        throw new Error(phoneError.message || "Не удалось сохранить телефон");
      }

      Alert.alert("Готово", "Профиль обновлён");
      router.back();
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Не удалось сохранить профиль";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const displayedAvatarSource =
    avatarMarkedForRemoval || !avatarUri
      ? defaultAvatar
      : { uri: avatarUri };

  const showRemoveButton = !!avatarUri && !avatarMarkedForRemoval;

  if (!fontsLoaded) {
    return <View style={styles.screen} />;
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

      {/* Веха 69 «Клавиатура-2»: прокрутка сама следит за клавиатурой —
          активное поле видно целиком с рамкой; клавиатура не прячется
          при прокрутке, тап по пустому месту — прячет. */}
      <KeyboardAwareScrollView
          style={styles.keyboardWrap}
          bottomOffset={24}
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.title}>Редактирование</Text>
          <Text style={styles.subtitle}>РЕЖИМ МОДЕРАЦИИ</Text>

          <Tekmet style={styles.tekmet} />

          <Text style={styles.requiredNote}>
            Поля со звёздочкой (*) обязательны
          </Text>

          <View style={styles.avatarWrapper}>
            <TouchableOpacity
              style={styles.avatarPicker}
              onPress={handlePickImage}
              activeOpacity={0.85}
            >
              <Image
                source={displayedAvatarSource}
                style={styles.avatarImage}
              />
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

          <Text style={styles.avatarHint}>
            Нажмите, чтобы изменить фото профиля
          </Text>

          <TextInput
            placeholder="Имя *"
            placeholderTextColor={C.placeholder}
            style={styles.input}
            value={firstName}
            onChangeText={(text) => {
              setFirstName(text);
              setError("");
            }}
          />

          <TextInput
            placeholder="Фамилия *"
            placeholderTextColor={C.placeholder}
            style={styles.input}
            value={lastName}
            onChangeText={(text) => {
              setLastName(text);
              setError("");
            }}
          />

          <View style={[styles.input, styles.disabledInput]}>
            <Text style={styles.disabledInputText}>
              Почта недоступна для редактирования
            </Text>
          </View>

          <Text style={styles.hint}>
            Почту в режиме модерации изменять нельзя.
          </Text>

          <TextInput
            placeholder="Номер телефона *"
            placeholderTextColor={C.placeholder}
            style={styles.input}
            value={phone}
            onChangeText={(text) => {
              setPhone(text);
              setError("");
            }}
            keyboardType="phone-pad"
          />

          <View style={styles.switchRow}>
            <View style={styles.switchTextWrap}>
              <Text style={styles.switchTitle}>
                Показывать номер в профиле
              </Text>
              <Text style={styles.switchHint}>
                Выключите, чтобы номер был доступен только администрации
              </Text>
            </View>
            <Switch
              value={phoneVisible}
              onValueChange={setPhoneVisible}
              trackColor={{ false: C.switchOffAlt, true: C.switchOnAlt }}
              thumbColor={phoneVisible ? C.switchThumbOn : C.switchThumbOffAlt}
            />
          </View>

          <View style={styles.switchRow}>
            <View style={styles.switchTextWrap}>
              <Text style={styles.switchTitle}>У человека есть WhatsApp</Text>
              <Text style={styles.switchHint}>
                При открытом номере в анкете появится кнопка WhatsApp
              </Text>
            </View>
            <Switch
              value={hasWhatsapp}
              onValueChange={setHasWhatsapp}
              trackColor={{ false: C.switchOffAlt, true: C.switchOnAlt }}
              thumbColor={hasWhatsapp ? C.switchThumbOn : C.switchThumbOffAlt}
            />
          </View>

          <TextInput
            placeholder="Дата рождения (ДД.ММ.ГГГГ) *"
            placeholderTextColor={C.placeholder}
            style={styles.input}
            value={birthDateInput}
            onChangeText={(text) => {
              setBirthDateInput(text);
              setError("");
            }}
          />

          <LocationFields
            pairs={locations}
            onChange={(next) => {
              setLocations(next);
              setError("");
            }}
          />

          <FormTitle>СФЕРА И ПРОФЕССИЯ</FormTitle>

          <TouchableOpacity
            style={styles.selectField}
            activeOpacity={0.85}
            onPress={() => setShowCategoryOptions((prev) => !prev)}
          >
            <Text
              style={[
                styles.selectFieldText,
                !category && styles.selectPlaceholderText,
              ]}
            >
              {category || "Сфера деятельности *"}
            </Text>
            <Text style={styles.selectArrow}>
              {showCategoryOptions ? "▲" : "▼"}
            </Text>
          </TouchableOpacity>

          {showCategoryOptions && (
            <View style={styles.optionsBox}>
              {categories.map((item) => (
                <TouchableOpacity
                  key={item}
                  style={styles.optionItem}
                  onPress={() => {
                    setCategory(item);
                    setShowCategoryOptions(false);
                    setError("");
                  }}
                >
                  <Text style={styles.optionText}>{item}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <TextInput
            placeholder="Профессия *"
            placeholderTextColor={C.placeholder}
            style={styles.input}
            value={profession}
            onChangeText={(text) => {
              setProfession(text);
              setError("");
            }}
          />

          {/* Место работы — по желанию, до трёх (Веха 85). */}
          <WorkplaceFields
            places={workplaces}
            onChange={(next) => {
              setWorkplaces(next);
              setError("");
            }}
            cities={formCities(locations)}
          />

          <GrowingInput
            placeholder="Чем я могу быть полезен сообществу? *"
            placeholderTextColor={C.placeholder}
            style={[styles.input, styles.textArea]}
            value={bio}
            onChangeText={(text) => {
              setBio(text);
              setError("");
            }}
            multiline
            textAlignVertical="top"
          />

          <TextInput
            placeholder="Telegram, например @murat123"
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

          <TextInput
            placeholder="Instagram, например @murat123"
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

          <GrowingInput
            placeholder="Дополнительные сведения (портфолио, отзывы, ссылки)"
            placeholderTextColor={C.placeholder}
            style={[styles.input, styles.textArea]}
            value={extraInfo}
            onChangeText={(text) => {
              setExtraInfo(text);
              setError("");
            }}
            multiline
            textAlignVertical="top"
          />

          {!!error && <Text style={styles.error}>{error}</Text>}

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleSave}
            disabled={saving}
            style={[
              styles.primaryButton,
              styles.primaryShadow,
              saving && styles.disabled,
              !saving && !formValid && styles.primaryIdle,
            ]}
          >
            <Text
              style={[
                styles.primaryButtonText,
                !saving && !formValid && styles.primaryIdleText,
              ]}
            >
              {saving ? "Сохранение..." : "Сохранить"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() =>
              router.replace({
                pathname: "/user-profile",
                params: {
                  userId,
                  mode: "moderation",
                },
              })
            }
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>Отмена</Text>
          </TouchableOpacity>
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

  keyboardWrap: {
    flex: 1,
  },

  loader: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: C.screen,
  },

  container: {
    paddingHorizontal: 28,
    paddingTop: 56,
    paddingBottom: 48,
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

  requiredNote: {
    fontSize: 12.5,
    color: C.textFaint,
    textAlign: "center",
    marginBottom: 18,
  },

  avatarWrapper: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
    position: "relative",
  },

  avatarPicker: {
    alignSelf: "center",
  },

  avatarImage: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: C.imageStub,
  },

  removeAvatarButton: {
    position: "absolute",
    right: "50%",
    marginRight: -72,
    top: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.buttonPlain,
    borderWidth: 0.75,
    borderColor: C.line45,
    alignItems: "center",
    justifyContent: "center",
  },

  removeAvatarText: {
    fontSize: 16,
    fontWeight: "600",
    color: C.textMuted,
  },

  avatarHint: {
    textAlign: "center",
    color: C.textFaint,
    fontSize: 12.5,
    marginBottom: 18,
  },

  input: {
    minHeight: 52,
    borderWidth: 0.75,
    borderColor: C.line45,
    borderRadius: 16,
    paddingHorizontal: 16,
    marginBottom: 12,
    backgroundColor: C.field,
    fontSize: 15.5,
    color: C.text,
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : {}),
  },

  disabledInput: {
    backgroundColor: C.neutralTint06,
    justifyContent: "center",
  },

  disabledInputText: {
    fontSize: 15.5,
    color: C.textHint,
  },

  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 0.75,
    borderColor: C.line45,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: C.field,
    marginBottom: 12,
  },

  switchTextWrap: {
    flex: 1,
    paddingRight: 12,
  },

  switchTitle: {
    fontSize: 14.5,
    fontWeight: "600",
    color: C.text,
    marginBottom: 4,
  },

  switchHint: {
    fontSize: 12.5,
    color: C.textHint,
    lineHeight: 17,
  },

  selectField: {
    minHeight: 52,
    borderWidth: 0.75,
    borderColor: C.line45,
    borderRadius: 16,
    paddingHorizontal: 16,
    marginBottom: 12,
    backgroundColor: C.field,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  selectFieldText: {
    flex: 1,
    fontSize: 15.5,
    color: C.text,
  },

  selectPlaceholderText: {
    color: C.textHint,
  },

  selectArrow: {
    fontSize: 12,
    color: C.caption,
    marginLeft: 10,
  },

  optionsBox: {
    borderWidth: 0.75,
    borderColor: C.line28,
    borderRadius: 16,
    backgroundColor: C.menu,
    marginTop: -4,
    marginBottom: 12,
    overflow: "hidden",
  },

  optionItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 0.75,
    borderBottomColor: C.line14,
  },

  optionText: {
    fontSize: 15,
    color: C.textSoft,
  },

  textArea: {
    height: 110,
    paddingTop: 14,
    paddingBottom: 14,
    textAlignVertical: "top",
  },

  hint: {
    fontSize: 12.5,
    color: C.textFaint,
    marginTop: -4,
    marginBottom: 12,
    marginLeft: 4,
    lineHeight: 17,
  },

  error: {
    color: C.dangerText,
    marginBottom: 12,
    fontSize: 14,
    textAlign: "center",
  },

  primaryButton: {
    backgroundColor: C.accentFill,
    paddingVertical: 16,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
    marginTop: 8,
  },

  primaryShadow: {
    shadowColor: C.shadowAccent,
    shadowOpacity: 0.45,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },

  primaryButtonText: {
    color: C.onColor,
    fontSize: 16,
    fontWeight: "600",
  },

  secondaryButton: {
    backgroundColor: C.buttonPlain,
    borderWidth: 0.75,
    borderColor: C.line45,
    paddingVertical: 16,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
    marginTop: 12,
  },

  secondaryButtonText: {
    color: C.title,
    fontSize: 16,
    fontWeight: "600",
  },

  // Не всё заполнено: серая и плоская (как components/PrimaryButton).
  primaryIdle: {
    backgroundColor: C.disabledFill,
    shadowOpacity: 0,
    elevation: 0,
  },

  primaryIdleText: {
    color: C.textMuted,
  },

  disabled: {
    opacity: 0.7,
  },
});
