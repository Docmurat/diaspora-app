// Минги-Тау · настройки сборки поверх app.json (Веха 78).
//
// Всё основное живёт в app.json. Этот файл добавляет к нему только то,
// что нужно ОДНОЙ сборке — для Google Play (профиль "play" в eas.json
// ставит APP_STORE=play):
//   • файл Firebase google-services.json — по нему телефон получает от
//     Google адрес для пушей (FCM). Сам файл НЕ лежит в репозитории
//     (он публичный): он хранится на серверах Expo как переменная-файл
//     GOOGLE_SERVICES_JSON (окружение production), копия у владельца —
//     C:\dev\Backups\google-services.json;
//   • плагин expo-notifications: значок пуша (белый текмет) и цвет.
// Сборка для RuStore (профиль "production") и обновления по воздуху
// (eas update) этот файл не меняет — у них всё как раньше.
module.exports = ({ config }) => {
  if (process.env.APP_STORE !== "play") return config;

  const android = { ...config.android };
  const googleServices = process.env.GOOGLE_SERVICES_JSON;
  if (googleServices) {
    android.googleServicesFile = googleServices;
  } else if (process.env.EAS_BUILD) {
    // На сервере сборки без файла Firebase пуши не заработают —
    // лучше упасть сразу и понятно, чем собрать «немую» версию.
    throw new Error(
      "app.config.js: нет переменной GOOGLE_SERVICES_JSON (файл Firebase) в окружении production на expo.dev",
    );
  }

  return {
    ...config,
    android,
    plugins: [
      ...(config.plugins || []),
      [
        "expo-notifications",
        {
          icon: "./assets/notification-icon/notification_icon-xxxhdpi.png",
          color: "#69B78D",
          defaultChannel: "mingi-default",
        },
      ],
    ],
  };
};
