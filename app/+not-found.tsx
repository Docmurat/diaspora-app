// Неверная или устаревшая ссылка (29.12.2026) — раньше здесь был
// английский экран «Unmatched Route».
import { router } from "expo-router";

import ErrorScreen from "../components/ErrorScreen";
import { t, useLanguage } from "../services/i18nService";

export default function NotFoundScreen() {
  useLanguage(); // перерисовка при смене языка
  return (
    <ErrorScreen
      title={t("err.noPage.title")}
      text={t("err.noPage.text")}
      button={t("err.noPage.home")}
      onPress={() => router.replace("/")}
    />
  );
}
