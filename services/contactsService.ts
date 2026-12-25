// Чистильщик контактов (Веха 62): ники Telegram/Instagram и номер для
// WhatsApp. Одно правило в одном месте — в базе храним чистое имя без
// «@» и ссылок, а все экраны показывают его одинаково.

// Ссылка на профиль где угодно в тексте; t.me/s/имя — веб-просмотр.
const PROFILE_LINK =
  /(?:t\.me|telegram\.me|telegram\.dog|instagram\.com|instagr\.am)\/(?:s\/|_u\/)?@?([A-Za-z0-9._]+)/i;
const APP_LINK = /(?:domain|username)=([A-Za-z0-9._]+)/i; // tg://resolve?domain=…
// Подписи, которые пишут рядом с ником: «инста: doc_murat».
const LABELS =
  /(?:telegram|телеграмм?|телега|тг|tg|instagram|инстаграмм?|инста|insta|inst|мой|my|ник|nick|аккаунт|account)(?=[\s:—–-]|$)[\s:—–-]*/gi;

// Оставляет от ввода только ник, как бы человек его ни вставил
// (26.12.2026): «@doc_murat», «doc_murat», «https://instagram.com/
// doc_murat/?igsh=…», «t.me/doc_murat», «инста: doc_murat» → «doc_murat».
// Не разобрали (пробелы, несколько слов) — сохраняем как ввели
// (решение владельца).
export function normalizeHandle(raw?: string | null): string | null {
  const trimmed = (raw || "").replace(/[\u200B-\u200F\uFEFF]/g, "").trim();
  if (!trimmed) return null;

  const clean = (name: string) => name.replace(/\.+$/, "");

  // Приглашение в группу или номер (t.me/+…) — это не ник.
  if (/t\.me\/(\+|joinchat)/i.test(trimmed)) return trimmed;

  const link = trimmed.match(PROFILE_LINK) || trimmed.match(APP_LINK);
  if (link && clean(link[1])) return clean(link[1]);

  const at = trimmed.match(/(?:^|[\s:(])@+\s?([A-Za-z0-9._]+)/);
  if (at && clean(at[1])) return clean(at[1]);

  // «telegram» целиком может быть и ником — подписи снимаем, только если
  // после них что-то осталось.
  const username = trimmed.replace(LABELS, "").trim() || trimmed;
  if (/^[A-Za-z0-9._]+$/.test(username) && clean(username)) {
    return clean(username);
  }

  return trimmed;
}

// Ушли из поля — сразу показываем, что получилось: «@doc_murat».
export function tidyHandle(raw?: string | null): string {
  return formatHandle(normalizeHandle(raw));
}

// Показ в анкетах: чистое имя — с собакой («@doc_murat»),
// всё остальное — как есть.
export function formatHandle(value?: string | null): string {
  const v = (value || "").trim();
  if (!v) return "";
  return /^[A-Za-z0-9._]+$/.test(v) ? `@${v}` : v;
}

// Номер для wa.me: только цифры в международном виде.
// «8 928 123-45-67» → «79281234567»; «+7 (928) …» → «7928…»;
// «00 49 …» (европейская запись) → «49…».
export function whatsappDigits(phone?: string | null): string {
  let digits = (phone || "").replace(/\D/g, "");

  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }

  // Российская домашняя запись с восьмёркой → международная с семёркой
  if (digits.length === 11 && digits.startsWith("8")) {
    digits = "7" + digits.slice(1);
  }

  return digits;
}

// Чистка номера при сохранении: в базе — строго «+79281234567»,
// как бы человек ни записал («8 928…», «+7 (928)…», «0049…»).
// Не похожее на номер — сохраняем как ввели (решение владельца).
export function normalizePhone(raw?: string | null): string | null {
  const trimmed = (raw || "").trim();
  if (!trimmed) return null;

  const digits = whatsappDigits(trimmed);

  if (digits.length < 10 || digits.length > 15) return trimmed;

  return "+" + digits;
}

// Единый показ номера в анкетах: российские — «+7 928 123-45-67»,
// зарубежные — «+90 5321112233», не-номера — как есть.
export function formatPhone(value?: string | null): string {
  const v = (value || "").trim();
  if (!v) return "";

  const digits = whatsappDigits(v);

  if (digits.length === 11 && digits.startsWith("7")) {
    return (
      "+7 " +
      digits.slice(1, 4) +
      " " +
      digits.slice(4, 7) +
      "-" +
      digits.slice(7, 9) +
      "-" +
      digits.slice(9, 11)
    );
  }

  if (digits.length >= 10 && digits.length <= 15) {
    return "+" + digits.slice(0, 2) + " " + digits.slice(2);
  }

  return v;
}
