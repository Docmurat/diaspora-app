// Новый пост на Стене помощи (Веха 52, вложения — Веха 55).
// Тип (Вопрос/Предложение) → категория → текст → вложения: до 10 фото
// и до 10 файлов (лимиты — в helpService, общие с сервисом).
// В чувствительных категориях (Медицина, Юриспруденция) появляется
// скрытый блок: текст + такие же вложения (10 фото + 10 файлов),
// видимые только автору, модераторам и подтверждённым специалистам.
// Подтверждения и ошибки — экранные (Alert с «Да/Нет» в браузере
// не работает — правило проекта).

import {
  Philosopher_400Regular,
  Philosopher_700Bold,
  useFonts,
} from "@expo-google-fonts/philosopher";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { errorText } from "../services/errorService";
import {
  HELP_CATEGORIES,
  HelpPostType,
  MAX_FILES_PER_BLOCK,
  MAX_FILE_MB,
  MAX_PHOTOS_PER_BLOCK,
  NewHelpFile,
  SENSITIVE_CATEGORIES,
  checkHelpFileLimits,
  createHelpPost,
  isOwner,
} from "../services/helpService";
import { t, tCategory, useLanguage } from "../services/i18nService";
import { useSmartKeyboard } from "../lib/useSmartKeyboard";
import GrowingInput from "../components/GrowingInput";
import { C, barStyle } from "../lib/theme";
import { HoloEdge } from "../components/Shimmer";

// Размер файла человеческим языком: «2,4 МБ» / «310 КБ».
function formatSize(bytes: number | null): string {
  if (!bytes) return "";
  if (bytes >= 1024 * 1024)
    return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} ${t("chat.unit.mb")}`;
  return `${Math.max(1, Math.round(bytes / 1024))} ${t("chat.unit.kb")}`;
}

// Фото перед отправкой ужимаем до 1600 px — правило вложений (Веха 49).
// 24.12.2026: ужимаем по ДЛИННОЙ стороне (раньше только по ширине —
// вертикальные фото с телефона уходили почти целиком, до 5 МБ), сжатие
// 0,75. Обычное фото — 200–400 КБ вместо мегабайтов, лента грузится
// быстрее, качество на экране телефона то же.
async function preparePhoto(asset: {
  uri: string;
  width?: number;
  height?: number;
}): Promise<{ uri: string; name: string; mimeType: string }> {
  const w = asset.width || 0;
  const h = asset.height || 0;
  const resize =
    Math.max(w, h) > 1600
      ? [w >= h ? { resize: { width: 1600 } } : { resize: { height: 1600 } }]
      : [];

  const result = await ImageManipulator.manipulateAsync(asset.uri, resize, {
    compress: 0.75,
    format: ImageManipulator.SaveFormat.JPEG,
  });

  return {
    uri: result.uri,
    name: `photo-${Date.now()}.jpg`,
    mimeType: "image/jpeg",
  };
}

type PickedFile = NewHelpFile & { isImage: boolean };

export default function NewHelpPostScreen() {
  const lang = useLanguage(); // перерисовка при смене языка
  useSmartKeyboard(); // Веха 69: «умная клавиатура» включена на этом экране
  const insets = useSafeAreaInsets();
  const [fontsLoaded] = useFonts({
    Philosopher_400Regular,
    Philosopher_700Bold,
  });

  const [postType, setPostType] = useState<HelpPostType | null>(null);
  // Третий тип «Объявление» — только у основателя (Веха 67). Экранная
  // вежливость: настоящий запрет держит правило hp_insert в базе.
  const [canAnnounce, setCanAnnounce] = useState(false);
  useEffect(() => {
    isOwner()
      .then(setCanAnnounce)
      .catch(() => {});
  }, []);
  const isAnnouncement = postType === "announcement";
  const [category, setCategory] = useState("");
  // Категории — выпадающим списком: капсула сверху, чипы по нажатию.
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [body, setBody] = useState("");
  // Скрытый блок включается галочкой (только в чувствительных
  // категориях). Вместе с ним АВТОМАТИЧЕСКИ скрываются комментарии —
  // обсуждение видят и ведут только автор, модераторы и подтверждённые
  // специалисты категории (решение владельца).
  const [hiddenEnabled, setHiddenEnabled] = useState(false);
  const [hiddenBody, setHiddenBody] = useState("");
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isSensitive = SENSITIVE_CATEGORIES.includes(category);

  const openPhotos = files.filter((f) => !f.isHidden && f.isImage);
  const openDocs = files.filter((f) => !f.isHidden && !f.isImage);
  const hiddenPhotos = files.filter((f) => f.isHidden && f.isImage);
  const hiddenDocs = files.filter((f) => f.isHidden && !f.isImage);
  const hiddenFiles = files.filter((f) => f.isHidden);

  // Галочка скрытого блока стоит, а сам блок пуст (ни текста, ни
  // файлов) — публиковать нельзя: либо наполнить, либо снять галочку.
  const hiddenBlockEmpty =
    !isAnnouncement &&
    isSensitive &&
    hiddenEnabled &&
    !hiddenBody.trim() &&
    hiddenFiles.length === 0;

  // Объявлению нужен только текст: ни категории, ни вложений.
  const canSubmit = isAnnouncement
    ? body.trim().length > 0 && !submitting
    : !!postType &&
      !!category &&
      body.trim().length > 0 &&
      !hiddenBlockEmpty &&
      !submitting;

  // Фото: можно выбрать сразу несколько; лишние сверх лимита отрезаем
  // и говорим об этом.
  const pickPhoto = async (isHidden: boolean) => {
    setError("");

    const current = (isHidden ? hiddenPhotos : openPhotos).length;
    const room = MAX_PHOTOS_PER_BLOCK - current;

    if (room <= 0) {
      setError(
        t("newPost.limit.photos", {
          где: isHidden ? t("newPost.where.hidden") : t("newPost.photosLabel"),
          N: MAX_PHOTOS_PER_BLOCK,
        }),
      );
      return;
    }

    try {
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 1,
        allowsMultipleSelection: true,
        selectionLimit: room,
      });

      if (picked.canceled || !picked.assets?.length) return;

      const assets = picked.assets.slice(0, room);
      const prepared: PickedFile[] = [];

      for (const asset of assets) {
        const photo = await preparePhoto(asset);
        prepared.push({
          uri: photo.uri,
          name: photo.name,
          mimeType: photo.mimeType,
          size: null,
          isHidden,
          isImage: true,
        });
      }

      setFiles((prev) => [...prev, ...prepared]);

      if (picked.assets.length > room) {
        setError(
          t("newPost.limit.photosAdded", {
            X: room,
            Y: picked.assets.length,
            N: MAX_PHOTOS_PER_BLOCK,
          }),
        );
      }
    } catch (e) {
      console.log("Фото не выбралось:", e);
      setError(t("newPost.error.addPhoto"));
    }
  };

  // Файлы (документы): тоже несколько за раз. Картинка, выбранная как
  // «файл», считается фото — уходит в коллаж, но лимит у неё фотографий.
  const pickDocument = async (isHidden: boolean) => {
    setError("");

    const current = (isHidden ? hiddenDocs : openDocs).length;
    const room = MAX_FILES_PER_BLOCK - current;

    if (room <= 0) {
      setError(
        t("newPost.limit.files", {
          где: isHidden ? t("newPost.where.hidden") : t("newPost.where.files"),
          N: MAX_FILES_PER_BLOCK,
        }),
      );
      return;
    }

    try {
      const picked = await DocumentPicker.getDocumentAsync({
        copyToCacheDirectory: true,
        multiple: true,
      });

      if (picked.canceled || !picked.assets?.length) return;

      const accepted: PickedFile[] = [];
      let skippedBig = 0;
      let skippedLimit = 0;

      for (const asset of picked.assets) {
        if (asset.size && asset.size > MAX_FILE_MB * 1024 * 1024) {
          skippedBig += 1;
          continue;
        }
        const isImage = (asset.mimeType || "").startsWith("image/");
        if (!isImage && accepted.filter((a) => !a.isImage).length >= room) {
          skippedLimit += 1;
          continue;
        }
        accepted.push({
          uri: asset.uri,
          name: asset.name || `file-${Date.now()}`,
          mimeType: asset.mimeType || "application/octet-stream",
          size: asset.size ?? null,
          isHidden,
          isImage,
        });
      }

      setFiles((prev) => [...prev, ...accepted]);

      if (skippedBig > 0) {
        setError(t("newPost.limit.fileBig", { X: skippedBig, N: MAX_FILE_MB }));
      } else if (skippedLimit > 0) {
        setError(
          t("newPost.limit.filesMany", {
            X: skippedLimit,
            N: MAX_FILES_PER_BLOCK,
          }),
        );
      }
    } catch (e) {
      console.log("Файл не выбрался:", e);
      setError(t("newPost.error.addFile"));
    }
  };

  const removeFile = (uri: string) => {
    setFiles((prev) => prev.filter((f) => f.uri !== uri));
  };

  const chooseCategory = (next: string) => {
    setCategory(next);
    setError("");

    // Ушли из чувствительной категории — скрытый блок теряет смысл,
    // тихо вычищаем его содержимое, чтобы не уехало в базу.
    if (!SENSITIVE_CATEGORIES.includes(next)) {
      setHiddenEnabled(false);
      setHiddenBody("");
      setFiles((prev) => prev.filter((f) => !f.isHidden));
    }
  };

  const toggleHiddenBlock = () => {
    setError("");

    if (hiddenEnabled) {
      // Галочку сняли — содержимое блока вычищаем, чтобы не уехало.
      setHiddenEnabled(false);
      setHiddenBody("");
      setFiles((prev) => prev.filter((f) => !f.isHidden));
    } else {
      setHiddenEnabled(true);
    }
  };

  const submit = async () => {
    if (submitting) return;
    if (!canSubmit || !postType) {
      // Серая кнопка: говорим, чего не хватает (про пустой скрытый блок
      // подсказка уже висит на экране).
      if (!hiddenBlockEmpty) setError(t("register.error.fillAll"));
      return;
    }

    const limitError = checkHelpFileLimits(
      files.map(({ isImage, ...file }) => file),
    );
    if (limitError) {
      setError(limitError);
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const { failedFiles } = await createHelpPost(
        isAnnouncement
          ? {
              // Объявление основателя: только текст (Веха 67).
              category: "",
              postType: "announcement",
              body,
              hiddenBody: "",
              commentsHidden: false,
              files: [],
            }
          : {
              category,
              postType,
              body,
              hiddenBody: isSensitive && hiddenEnabled ? hiddenBody : "",
              // Есть скрытый блок → обсуждение автоматически только для
              // допущенных (галочка одна, решение владельца).
              commentsHidden: isSensitive && hiddenEnabled,
              files:
                isSensitive && hiddenEnabled
                  ? files.map(({ isImage, ...file }) => file)
                  : files
                      .filter((f) => !f.isHidden)
                      .map(({ isImage, ...file }) => file),
            },
      );

      if (failedFiles.length > 0) {
        console.log("Не загрузились файлы:", failedFiles.join(", "));
      }

      router.back();
    } catch (e: any) {
      console.log("Пост не создался:", e);
      setError(errorText(e, t("newPost.error.publish")));
      setSubmitting(false);
    }
  };

  if (!fontsLoaded) {
    return <View style={styles.emptyBg} />;
  }

  return (
    <View style={styles.screen}>
      <StatusBar style={barStyle} />

      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        {Platform.OS === "web" ? (
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="chevron-back" size={26} color={C.title} />
          </TouchableOpacity>
        ) : (
          <View style={styles.backButton} />
        )}

        <Text style={styles.headerTitle}>{t("newPost.title")}</Text>

        <View style={styles.backButton} />
      </View>

      {/* Веха 69 «Клавиатура-2»: прокрутка сама следит за клавиатурой —
          активное поле видно целиком с рамкой; клавиатура не прячется
          при прокрутке, тап по пустому месту — прячет. */}
      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        bottomOffset={24}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Тип поста */}
        <Text style={styles.label}>{t("newPost.whatIsIt")}</Text>

        <View style={styles.typeRow}>
          {(
            [
              [
                "question",
                t("newPost.type.question"),
                t("newPost.type.questionHint"),
              ],
              ["offer", t("newPost.type.offer"), t("newPost.type.offerHint")],
            ] as const
          ).map(([value, title, hint]) => {
            const active = postType === value;

            return (
              <TouchableOpacity
                key={value}
                style={[styles.typeCard, active && styles.typeCardActive]}
                activeOpacity={0.8}
                onPress={() => setPostType(value)}
              >
                <HoloEdge of={[styles.typeCard, active && styles.typeCardActive]} />
                <Text
                  style={[
                    styles.typeCardTitle,
                    active && styles.typeCardTitleActive,
                  ]}
                >
                  {title}
                </Text>
                <Text
                  style={[
                    styles.typeCardHint,
                    active && styles.typeCardHintActive,
                  ]}
                >
                  {hint}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Объявление — третий тип, только у основателя (Веха 67):
            широкая красноватая карточка под парой Вопрос/Предложение.
            ⚠️ Тексты по-русски на всех языках — ключи в сводную
            таблицу переводов при следующей правке. */}
        {canAnnounce && (
          <TouchableOpacity
            style={[
              styles.announceCard,
              isAnnouncement && styles.announceCardActive,
            ]}
            activeOpacity={0.8}
            onPress={() => {
              setPostType("announcement");
              setError("");
            }}
          >
            <View style={styles.announceTitleRow}>
              <Ionicons
                name="megaphone-outline"
                size={16}
                color={isAnnouncement ? C.onColor : C.dangerTextDeep}
              />
              <Text
                style={[
                  styles.typeCardTitle,
                  !isAnnouncement && styles.announceTitle,
                  isAnnouncement && styles.typeCardTitleActive,
                ]}
              >
                Объявление
              </Text>
            </View>
            <Text
              style={[
                styles.typeCardHint,
                isAnnouncement && styles.typeCardHintActive,
              ]}
            >
              Важная новость для всех участников: только текст, без
              комментариев. Уведомление придёт каждому.
            </Text>
          </TouchableOpacity>
        )}

        {/* Категория — у объявления её нет */}
        {!isAnnouncement && (
          <>
        <Text style={styles.label}>{t("newPost.category")}</Text>

        <TouchableOpacity
          style={[styles.catSelect, categoryOpen && styles.catSelectOpen]}
          activeOpacity={0.8}
          onPress={() => setCategoryOpen((v) => !v)}
        >
          <HoloEdge of={[styles.catSelect, categoryOpen && styles.catSelectOpen]} />
          <Text style={[styles.catSelectText, !category && styles.catSelectPh]}>
            {category ? tCategory(category) : t("newPost.category")}
          </Text>
          <Ionicons
            name={categoryOpen ? "chevron-up" : "chevron-down"}
            size={16}
            color={C.textSoft}
          />
        </TouchableOpacity>

        {categoryOpen && (
          <View style={styles.chipsWrap}>
            {HELP_CATEGORIES.map((item) => {
              const active = category === item;

              return (
                <TouchableOpacity
                  key={item}
                  style={[styles.chip, active && styles.chipActive]}
                  activeOpacity={0.75}
                  onPress={() => {
                    chooseCategory(item);
                    setCategoryOpen(false);
                  }}
                >
                  <HoloEdge of={[styles.chip, active && styles.chipActive]} />
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                  >
                    {tCategory(item)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
          </>
        )}

        {/* Текст */}
        <Text style={styles.label}>{t("newPost.text")}</Text>

        <GrowingInput
          style={styles.bodyInput}
          multiline
          placeholder={t("newPost.textPh")}
          placeholderTextColor={C.placeholder}
          value={body}
          onChangeText={(v) => {
            setBody(v);
            setError("");
          }}
        />

        {/* Вложений и скрытого блока у объявления нет — только текст */}
        {!isAnnouncement && (
          <>
        {/* Открытые вложения: фото коллажем, файлы строками (Веха 55) */}
        <View style={styles.labelRow}>
          <Text style={styles.label}>{t("newPost.photosPublic")}</Text>
          <Text style={styles.counter}>
            {openPhotos.length} / {MAX_PHOTOS_PER_BLOCK}
          </Text>
        </View>

        <View style={styles.filesRow}>
          {openPhotos.map((file) => (
            <View key={file.uri} style={styles.photoWrap}>
              <Image source={{ uri: file.uri }} style={styles.photo} />
              <TouchableOpacity
                style={styles.photoRemove}
                onPress={() => removeFile(file.uri)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={13} color={C.onColor} />
              </TouchableOpacity>
            </View>
          ))}

          {openPhotos.length < MAX_PHOTOS_PER_BLOCK && (
            <TouchableOpacity
              style={styles.addTile}
              activeOpacity={0.75}
              onPress={() => pickPhoto(false)}
            >
              <Ionicons name="image-outline" size={22} color={C.caption} />
              <Text style={styles.addTileText}>{t("newPost.photosLabel")}</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.labelRow}>
          <Text style={styles.label}>{t("newPost.filesPublic")}</Text>
          <Text style={styles.counter}>
            {openDocs.length} / {MAX_FILES_PER_BLOCK}
          </Text>
        </View>

        {openDocs.map((file) => (
          <View key={file.uri} style={styles.docRow}>
            <HoloEdge of={styles.docRow} />
            <Ionicons name="document-text-outline" size={18} color={C.textSoft} />
            <Text style={styles.docRowName} numberOfLines={1}>
              {file.name}
            </Text>
            {!!file.size && (
              <Text style={styles.docRowSize}>{formatSize(file.size)}</Text>
            )}
            <TouchableOpacity
              onPress={() => removeFile(file.uri)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close" size={18} color={C.textFaint} />
            </TouchableOpacity>
          </View>
        ))}

        {openDocs.length < MAX_FILES_PER_BLOCK && (
          <TouchableOpacity
            style={styles.addDocButton}
            activeOpacity={0.75}
            onPress={() => pickDocument(false)}
          >
            <HoloEdge of={styles.addDocButton} />
            <Ionicons name="attach-outline" size={16} color={C.title} />
            <Text style={styles.hiddenAddText}>{t("newPost.addFile")}</Text>
            <Text style={styles.addDocHint}>
              {t("newPost.upToMb", { N: MAX_FILE_MB })}
            </Text>
          </TouchableOpacity>
        )}

        {/* Скрытый блок — только в чувствительных категориях.
            Снаружи — галочка с пояснением; включили — раскрывается
            ввод. Вместе с блоком автоматически скрываются комментарии. */}
        {isSensitive && (
          <TouchableOpacity
            style={styles.hiddenToggle}
            activeOpacity={0.75}
            onPress={toggleHiddenBlock}
          >
            <Ionicons
              name={hiddenEnabled ? "checkbox" : "square-outline"}
              size={20}
              color={hiddenEnabled ? C.accent : C.textHint}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.hiddenToggleTitle}>
                {t("newPost.addHidden")}
              </Text>
              <Text style={styles.hiddenToggleHint}>
                {t("newPost.hiddenNote", { категория: tCategory(category) })}
              </Text>
            </View>
          </TouchableOpacity>
        )}

        {isSensitive && hiddenEnabled && (
          <View style={styles.hiddenBlock}>
            <HoloEdge of={styles.hiddenBlock} />
            <View style={styles.hiddenHeader}>
              <Ionicons name="lock-closed" size={15} color={C.title} />
              <Text style={styles.hiddenTitle}>{t("post.hiddenTitle")}</Text>
            </View>

            <Text style={styles.hiddenHint}>
              {t("newPost.hiddenComments", { категория: tCategory(category) })}
            </Text>

            <GrowingInput
              style={styles.hiddenInput}
              multiline
              placeholder={t("newPost.hiddenTextPh")}
              placeholderTextColor={C.placeholder}
              value={hiddenBody}
              onChangeText={setHiddenBody}
            />

            <View style={styles.labelRow}>
              <Text style={styles.hiddenSubLabel}>
                {t("newPost.photosLabel")}
              </Text>
              <Text style={styles.counter}>
                {hiddenPhotos.length} / {MAX_PHOTOS_PER_BLOCK}
              </Text>
            </View>

            <View style={styles.filesRow}>
              {hiddenPhotos.map((file) => (
                <View key={file.uri} style={styles.photoWrap}>
                  <Image source={{ uri: file.uri }} style={styles.photo} />
                  <TouchableOpacity
                    style={styles.photoRemove}
                    onPress={() => removeFile(file.uri)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="close" size={13} color={C.onColor} />
                  </TouchableOpacity>
                </View>
              ))}

              {hiddenPhotos.length < MAX_PHOTOS_PER_BLOCK && (
                <TouchableOpacity
                  style={styles.addTile}
                  activeOpacity={0.75}
                  onPress={() => pickPhoto(true)}
                >
                  <Ionicons name="image-outline" size={22} color={C.caption} />
                  <Text style={styles.addTileText}>
                    {t("newPost.photosLabel")}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.labelRow}>
              <Text style={styles.hiddenSubLabel}>
                {t("newPost.filesLabel")}
              </Text>
              <Text style={styles.counter}>
                {hiddenDocs.length} / {MAX_FILES_PER_BLOCK}
              </Text>
            </View>

            {hiddenDocs.map((file) => (
              <View key={file.uri} style={styles.docRow}>
                <HoloEdge of={styles.docRow} />
                <Ionicons
                  name="document-text-outline"
                  size={18}
                  color={C.textSoft}
                />
                <Text style={styles.docRowName} numberOfLines={1}>
                  {file.name}
                </Text>
                {!!file.size && (
                  <Text style={styles.docRowSize}>{formatSize(file.size)}</Text>
                )}
                <TouchableOpacity
                  onPress={() => removeFile(file.uri)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="close" size={18} color={C.textFaint} />
                </TouchableOpacity>
              </View>
            ))}

            {hiddenDocs.length < MAX_FILES_PER_BLOCK && (
              <TouchableOpacity
                style={styles.addDocButton}
                activeOpacity={0.75}
                onPress={() => pickDocument(true)}
              >
                <HoloEdge of={styles.addDocButton} />
                <Ionicons name="attach-outline" size={16} color={C.title} />
                <Text style={styles.hiddenAddText}>{t("newPost.addFile")}</Text>
                <Text style={styles.addDocHint}>
                  {t("newPost.upToMb", { N: MAX_FILE_MB })}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
          </>
        )}

        {!!error && <Text style={styles.errorText}>{error}</Text>}

        {hiddenBlockEmpty && (
          <Text style={styles.hiddenEmptyHint}>{t("newPost.hiddenEmpty")}</Text>
        )}

        <TouchableOpacity
          style={[
            styles.submitButton,
            submitting && styles.submitBusy,
            !submitting && !canSubmit && styles.submitIdle,
          ]}
          activeOpacity={0.85}
          disabled={submitting}
          onPress={submit}
        >
          {submitting ? (
            <ActivityIndicator color={C.onColor} size="small" />
          ) : (
            <Text
              style={[styles.submitText, !canSubmit && styles.submitIdleText]}
            >
              {t("newPost.publish")}
            </Text>
          )}
        </TouchableOpacity>

        <Text style={styles.requiredHint}>{t("register.requiredHint")}</Text>
      </KeyboardAwareScrollView>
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

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingBottom: 6,
  },

  backButton: {
    width: 40,
    alignItems: "flex-start",
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  headerTitle: {
    flex: 1,
    fontFamily: "Philosopher_700Bold",
    fontSize: 24,
    color: C.title,
    textAlign: "center",
  },

  container: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 60,
  },

  label: {
    fontSize: 13,
    fontWeight: "600",
    color: C.textSoft,
    marginTop: 18,
    marginBottom: 8,
  },

  typeRow: {
    flexDirection: "row",
    gap: 10,
  },

  typeCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 0.75,
    borderColor: C.line45,
    backgroundColor: C.field,
    paddingVertical: 12,
    paddingHorizontal: 12,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  typeCardActive: {
    backgroundColor: C.accentFill,
    borderColor: C.accentLine92,
  },

  typeCardTitle: {
    fontSize: 14.5,
    fontWeight: "600",
    color: C.title,
  },

  typeCardTitleActive: {
    color: C.onColor,
  },

  typeCardHint: {
    fontSize: 11.5,
    lineHeight: 15,
    color: C.textMuted,
    marginTop: 3,
  },

  typeCardHintActive: {
    color: C.onColorSoft90,
  },

  // «Объявление» — широкая красноватая карточка (только у основателя).
  announceCard: {
    borderRadius: 16,
    borderWidth: 0.75,
    borderColor: C.dangerLine50,
    backgroundColor: C.dangerTint07,
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginTop: 10,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  announceCardActive: {
    backgroundColor: C.dangerFill90,
    borderColor: C.dangerLine90,
  },

  announceTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  announceTitle: {
    color: C.dangerTextDeep,
  },

  catSelect: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    borderRadius: 16,
    borderWidth: 0.75,
    borderColor: C.line45,
    backgroundColor: C.field,
    paddingHorizontal: 14,
    paddingVertical: 12,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  catSelectOpen: {
    borderColor: C.accentLine92,
  },

  catSelectText: {
    fontSize: 14.5,
    fontWeight: "600",
    color: C.text,
  },

  catSelectPh: {
    color: C.textHint,
    fontWeight: "400",
  },

  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },

  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 0.75,
    borderColor: C.line45,
    backgroundColor: C.field,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  chipActive: {
    backgroundColor: C.accentFill,
    borderColor: C.accentLine92,
  },

  chipText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: C.textSoft,
  },

  chipTextActive: {
    color: C.onColor,
  },

  bodyInput: {
    minHeight: 120,
    borderRadius: 16,
    borderWidth: 0.75,
    borderColor: C.line45,
    backgroundColor: C.field,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14.5,
    lineHeight: 21,
    color: C.text,
    textAlignVertical: "top",
  },

  filesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },

  photoWrap: {
    width: 76,
    height: 76,
  },

  photo: {
    width: 76,
    height: 76,
    borderRadius: 14,
    backgroundColor: C.imageStub,
  },

  photoRemove: {
    position: "absolute",
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: C.dangerFill,
    borderWidth: 1.5,
    borderColor: C.photoRemoveEdge,
    alignItems: "center",
    justifyContent: "center",
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  addTile: {
    width: 76,
    height: 76,
    borderRadius: 14,
    borderWidth: 0.75,
    borderStyle: "dashed",
    borderColor: C.line45,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  addTileText: {
    fontSize: 11,
    color: C.caption,
  },

  hiddenBlock: {
    marginTop: 12,
    borderRadius: 18,
    borderWidth: 0.75,
    borderColor: C.line35,
    backgroundColor: C.soft,
    padding: 14,
  },

  hiddenHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  hiddenTitle: {
    fontSize: 14.5,
    fontWeight: "600",
    color: C.title,
  },

  hiddenHint: {
    fontSize: 12.5,
    lineHeight: 18,
    color: C.textSoft,
    marginTop: 6,
    marginBottom: 10,
  },

  hiddenInput: {
    minHeight: 80,
    borderRadius: 16,
    borderWidth: 0.75,
    borderColor: C.line45,
    backgroundColor: C.field,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14.5,
    lineHeight: 21,
    color: C.text,
    textAlignVertical: "top",
    marginBottom: 10,
  },

  // Кнопка «Добавить файл» — общая для открытого и скрытого блоков.
  addDocButton: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 0.75,
    borderColor: C.line45,
    backgroundColor: C.field,
    marginTop: 4,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  addDocHint: {
    fontSize: 11,
    color: C.textHint,
    marginLeft: 2,
  },

  // Подпись + счётчик «3 / 10» в одну строку.
  labelRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },

  counter: {
    fontSize: 12,
    color: C.textFaint,
    marginBottom: 8,
  },

  hiddenSubLabel: {
    fontSize: 12.5,
    fontWeight: "600",
    color: C.textSoft,
    marginTop: 4,
    marginBottom: 8,
  },

  // Строка файла с именем, размером и крестиком.
  docRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 14,
    borderWidth: 0.75,
    borderColor: C.line35,
    backgroundColor: C.card,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },

  docRowName: {
    flex: 1,
    fontSize: 13,
    color: C.textSoft,
  },

  docRowSize: {
    fontSize: 11.5,
    color: C.textFaint,
  },

  hiddenAddText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: C.title,
  },

  // Галочка «Добавить скрытый блок» — снаружи, до раскрытия блока.
  hiddenToggle: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 20,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  hiddenToggleTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: C.title,
  },

  hiddenToggleHint: {
    fontSize: 12,
    lineHeight: 17,
    color: C.textMuted,
    marginTop: 2,
  },

  errorText: {
    fontSize: 13,
    color: C.dangerText,
    textAlign: "center",
    marginTop: 16,
  },

  submitButton: {
    height: 52,
    borderRadius: 18,
    backgroundColor: C.accentFill,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 22,
    shadowColor: C.shadowAccent,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },

  // Не всё заполнено: серая и плоская (как components/PrimaryButton).
  submitIdle: {
    backgroundColor: C.disabledFill,
    shadowOpacity: 0,
    elevation: 0,
  },

  submitIdleText: {
    color: C.textMuted,
  },

  submitBusy: {
    opacity: 0.7,
  },

  submitText: {
    fontSize: 16,
    fontWeight: "600",
    color: C.onColor,
  },

  hiddenEmptyHint: {
    fontSize: 12.5,
    lineHeight: 18,
    color: C.warnIcon,
    textAlign: "center",
    marginTop: 14,
    paddingHorizontal: 10,
  },

  requiredHint: {
    fontSize: 12,
    color: C.textHint,
    textAlign: "center",
    marginTop: 12,
  },
});
