// «Заполните все обязательные поля: Номер телефона, Имя» — называем, чего
// именно не хватает (26.12.2026, замечание тестировщиков). Названия берём
// из подписей самих полей, без звёздочки и пояснений в скобках.

import { t } from "../services/i18nService";

export function missingFieldsText(
  fields: { ok: boolean; labels: string[] }[],
): string {
  const names = fields
    .filter((field) => !field.ok)
    .flatMap((field) => field.labels)
    .map((key) =>
      t(key)
        .replace(/\s*\([^)]*\)/g, "")
        .replace(/[*?]/g, "")
        .trim(),
    );

  const base = t("register.error.fillAll");
  return names.length > 0 ? `${base}: ${names.join(", ")}` : base;
}
