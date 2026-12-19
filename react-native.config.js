// Минги-Тау · настройки подключения родных библиотек (Веха 72).
//
// Пуши RuStore работают только на Android. Часть библиотеки «для iOS» —
// пустая заготовка без уведомлений, поэтому в будущую сборку для
// iPhone (App Store) она не подключается вовсе. Пуши на iPhone пойдут
// своим каналом (Apple, APNs) — отдельной вехой.
//
// Веха 73: в сборку для Google Play (APP_STORE=play, профиль "play" в
// eas.json) библиотека RuStore не подключается и на Android: Google Play
// своим пользователям шлёт пуши через FCM, а RuStore там не нужен.
const isPlay = process.env.APP_STORE === "play";

module.exports = {
  dependencies: {
    "react-native-rustore-push": {
      platforms: {
        ios: null,
        ...(isPlay ? { android: null } : {}),
      },
    },
  },
};
