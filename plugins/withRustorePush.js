// Минги-Тау · Пуш-уведомления RuStore — НА УРОВНЕ КОРОБКИ (Веха 72).
//
// Библиотека react-native-rustore-push (RuStore Push SDK 6.9.1, лежит в
// проекте файлом vendor/react-native-rustore-push-6.9.1-mt1.tgz) сама
// запускается, если в манифесте приложения есть строка с ID проекта
// из консоли RuStore (Push-уведомления → Проекты). Этот плагин вписывает
// её при сборке APK — папки android в проекте у нас нет. Ещё он ставит
// папку vendor/maven с библиотеками RuStore в список хранилищ сборки
// (см. ниже).
//
// ID проекта НЕ секрет (он и так вшит в каждый APK). Секретный
// СЕРВИСНЫЙ ТОКЕН живёт только на сервере в ~/supabase/.env.
//
// Подключение в app.json:
//   ["./plugins/withRustorePush", { "projectId": "…" }]
//
// Работает только в собранном APK; сайту и iPhone не нужен и не мешает.
const {
  withAndroidManifest,
  withProjectBuildGradle,
  AndroidConfig,
} = require("expo/config-plugins");

const PROJECT_ID_KEY = "ru.rustore.sdk.pushclient.project_id";
// Значок в строке состояния: одноцветный текмет (тот же, что у
// адаптивной иконки, android-icon-monochrome.png). Без него Android
// рисует на месте значка белый квадрат.
const ICON_KEY = "ru.rustore.sdk.pushclient.default_notification_icon";
const ICON_RESOURCE = "@mipmap/ic_launcher_monochrome";

// Библиотеки RuStore (группы ru.rustore.*) и ОК (ru.ok.tracer.*) для
// сборки лежат В САМОМ ПРОЕКТЕ, в vendor/maven: хранилища RuStore не
// пускают зарубежные серверы Expo (на этом упали сборки 18.12; из
// России они открываются). Папку наполняет scripts/fetch-rustore-sdk.js
// на компьютере владельца.
// exclusiveContent — эти группы ищутся ТОЛЬКО в vendor/maven и больше
// нигде (jitpack на чужой файл отвечает 401 и ронял сборку). Если файла
// в папке нет, ошибка сборки прямо покажет путь, где искали.
// (Адрес из самой библиотеки, artifactory-external.vkpartner.ru,
// RuStore закрыла; действующий — nexus-external.rustore.ru.)
const RUSTORE_MARK = "// Минги-Тау: библиотеки RuStore и ОК — только из vendor/maven (withRustorePush)";
const RUSTORE_LOCAL_REPO = [
  "exclusiveContent {",
  '  forRepository { maven { url "${rootDir}/../vendor/maven" } }',
  "  filter {",
  "    includeGroupByRegex 'ru\\\\.rustore(\\\\..*)?'",
  "    includeGroupByRegex 'ru\\\\.ok\\\\.tracer(\\\\..*)?'",
  "  }",
  "}",
];

function addRustoreRepo(gradle) {
  if (gradle.includes(RUSTORE_MARK)) return gradle; // уже вписано
  const block = /allprojects\s*\{\s*\n(\s*)repositories\s*\{\s*\n/;
  const m = gradle.match(block);
  if (!m) {
    throw new Error(
      "withRustorePush: не нашёл allprojects { repositories { в android/build.gradle",
    );
  }
  const indent = m[1] + "  ";
  const lines =
    indent + RUSTORE_MARK + "\n" +
    RUSTORE_LOCAL_REPO.map((l) => indent + l + "\n").join("");

  // Лучшее место — прямо перед строкой jitpack.
  const jitpack = /^[ \t]*maven\s*\{\s*url\s*['"]https:\/\/www\.jitpack\.io['"]\s*\}[ \t]*\n/m;
  if (jitpack.test(gradle)) {
    return gradle.replace(jitpack, (line) => lines + line);
  }
  // jitpack нет — тогда в начало списка.
  return gradle.replace(block, (whole) => whole + lines);
}

module.exports = function withRustorePush(config, props) {
  const projectId = props && props.projectId;
  if (!projectId || typeof projectId !== "string") {
    throw new Error(
      "withRustorePush: в app.json не указан projectId (ID проекта пушей из консоли RuStore).",
    );
  }

  config = withProjectBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== "groovy") {
      throw new Error("withRustorePush: ждал android/build.gradle на Groovy");
    }
    cfg.modResults.contents = addRustoreRepo(cfg.modResults.contents);
    return cfg;
  });

  return withAndroidManifest(config, (cfg) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(
      cfg.modResults,
    );
    AndroidConfig.Manifest.addMetaDataItemToMainApplication(
      app,
      PROJECT_ID_KEY,
      projectId,
    );
    AndroidConfig.Manifest.addMetaDataItemToMainApplication(
      app,
      ICON_KEY,
      ICON_RESOURCE,
      "resource",
    );
    return cfg;
  });
};
