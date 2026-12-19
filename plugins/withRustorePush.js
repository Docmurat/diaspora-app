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
const fs = require("fs");
const path = require("path");
const {
  withAndroidManifest,
  withDangerousMod,
  withProjectBuildGradle,
  AndroidConfig,
} = require("expo/config-plugins");

const PROJECT_ID_KEY = "ru.rustore.sdk.pushclient.project_id";
// Значок в строке состояния: белый текмет на прозрачном фоне (вырезан из
// android-icon-monochrome.png, 5 плотностей в assets/notification-icon).
// SDK RuStore ждёт ресурс типа drawable (не mipmap). Без значка Android
// рисует на его месте белый квадрат.
const ICON_KEY = "ru.rustore.sdk.pushclient.default_notification_icon";
const ICON_NAME = "notification_icon";
const ICON_RESOURCE = "@drawable/" + ICON_NAME;
const ICON_DENSITIES = ["mdpi", "hdpi", "xhdpi", "xxhdpi", "xxxhdpi"];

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

// ── Корневой сертификат HARICA ТОЛЬКО для серверов RuStore ────────────
// Сервер выдачи адресов vkpns.rustore.ru подписан международным центром
// HARICA (корень «HARICA TLS RSA Root CA 2021»). Этого корня нет в
// хранилище старых Android (на Huawei владельца его нет) — SDK падал с
// «Trust anchor for certification path not found» (журнал RuStore в
// Настройках, 18.12; цепочку проверили openssl с нашего сервера).
// Доверие этому корню — ТОЛЬКО для доменов rustore.ru и apptracer.ru. Соединения с
// нашим api.mingi-tau.ru и всё остальное проверяются как обычно.
// Файл: assets/certs/harica_tls_rsa_root_ca_2021.crt — из набора Mozilla
// (пакет ca-certificates), действует до 2045. НЕ .pem: такие закрыты в
// .gitignore и не доходят до сборки.
// (Сертификаты Минцифры пробовали 18.12 — не нужны, убраны.)
const CERTS = ["harica_tls_rsa_root_ca_2021"];
// apptracer.ru — журнал сбоев SDK, тот же корень HARICA (проверено 18.12).
const TRUSTED_DOMAINS = ["rustore.ru", "apptracer.ru"];
const NSC_NAME = "network_security_config";

function networkSecurityXml() {
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    "<!-- Минги-Тау (Веха 72), пишет plugins/withRustorePush.js -->",
    "<network-security-config>",
    "  <domain-config>",
    ...TRUSTED_DOMAINS.map(
      (d) => '    <domain includeSubdomains="true">' + d + "</domain>",
    ),
    "    <trust-anchors>",
    '      <certificates src="system" />',
    ...CERTS.map((c) => '      <certificates src="@raw/' + c + '" />'),
    "    </trust-anchors>",
    "  </domain-config>",
    "</network-security-config>",
    "",
  ].join("\n");
}

function withRustoreCerts(config) {
  config = withDangerousMod(config, [
    "android",
    async (cfg) => {
      const root = cfg.modRequest.projectRoot;
      const res = path.join(cfg.modRequest.platformProjectRoot, "app", "src", "main", "res");
      fs.mkdirSync(path.join(res, "raw"), { recursive: true });
      fs.mkdirSync(path.join(res, "xml"), { recursive: true });
      for (const c of CERTS) {
        const from = path.join(root, "assets", "certs", c + ".crt");
        if (!fs.existsSync(from)) {
          throw new Error("withRustorePush: нет файла сертификата " + from);
        }
        const to = path.join(res, "raw", c + ".crt");
        fs.copyFileSync(from, to);
        fs.chmodSync(to, 0o644);
      }
      fs.writeFileSync(path.join(res, "xml", NSC_NAME + ".xml"), networkSecurityXml());

      // Значок уведомлений (drawable-<плотность>/notification_icon.png).
      for (const d of ICON_DENSITIES) {
        const from = path.join(root, "assets", "notification-icon", ICON_NAME + "-" + d + ".png");
        if (!fs.existsSync(from)) {
          throw new Error("withRustorePush: нет файла значка " + from);
        }
        const dir = path.join(res, "drawable-" + d);
        fs.mkdirSync(dir, { recursive: true });
        const to = path.join(dir, ICON_NAME + ".png");
        fs.copyFileSync(from, to);
        fs.chmodSync(to, 0o644);
      }
      return cfg;
    },
  ]);

  return withAndroidManifest(config, (cfg) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(cfg.modResults);
    const current = app.$["android:networkSecurityConfig"];
    if (current && current !== "@xml/" + NSC_NAME) {
      throw new Error(
        "withRustorePush: в манифесте уже есть другой networkSecurityConfig: " + current,
      );
    }
    app.$["android:networkSecurityConfig"] = "@xml/" + NSC_NAME;
    return cfg;
  });
}

module.exports = function withRustorePush(config, props) {
  // Веха 73: сборка для Google Play (профиль "play" в eas.json ставит
  // APP_STORE=play) идёт БЕЗ RuStore — ни ID проекта, ни сертификата, ни
  // vendor/maven. Саму библиотеку из этой сборки выключает
  // react-native.config.js. Пуши в Google Play — своим каналом (FCM).
  if (process.env.APP_STORE === "play") {
    return config;
  }

  const projectId = props && props.projectId;
  if (!projectId || typeof projectId !== "string") {
    throw new Error(
      "withRustorePush: в app.json не указан projectId (ID проекта пушей из консоли RuStore).",
    );
  }

  config = withRustoreCerts(config);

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
