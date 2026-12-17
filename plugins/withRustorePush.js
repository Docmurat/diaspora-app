// Минги-Тау · Пуш-уведомления RuStore — НА УРОВНЕ КОРОБКИ (Веха 72).
//
// Библиотека react-native-rustore-push (RuStore Push SDK 6.9.1, лежит в
// проекте файлом vendor/react-native-rustore-push-6.9.1-mt1.tgz) сама
// запускается, если в манифесте приложения есть строка с ID проекта
// из консоли RuStore (Push-уведомления → Проекты). Этот плагин вписывает
// её при сборке APK — папки android в проекте у нас нет.
//
// ID проекта НЕ секрет (он и так вшит в каждый APK). Секретный
// СЕРВИСНЫЙ ТОКЕН живёт только на сервере в ~/supabase/.env.
//
// Подключение в app.json:
//   ["./plugins/withRustorePush", { "projectId": "…" }]
//
// Работает только в собранном APK; сайту и iPhone не нужен и не мешает.
const { withAndroidManifest, AndroidConfig } = require("expo/config-plugins");

const PROJECT_ID_KEY = "ru.rustore.sdk.pushclient.project_id";
// Значок в строке состояния: одноцветный текмет (тот же, что у
// адаптивной иконки, android-icon-monochrome.png). Без него Android
// рисует на месте значка белый квадрат.
const ICON_KEY = "ru.rustore.sdk.pushclient.default_notification_icon";
const ICON_RESOURCE = "@mipmap/ic_launcher_monochrome";

module.exports = function withRustorePush(config, props) {
  const projectId = props && props.projectId;
  if (!projectId || typeof projectId !== "string") {
    throw new Error(
      "withRustorePush: в app.json не указан projectId (ID проекта пушей из консоли RuStore).",
    );
  }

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
