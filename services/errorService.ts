// ТЕКСТ ОШИБКИ ДЛЯ ЧЕЛОВЕКА (29.12.2026). Участник увидел «insert or
// update on table "complaints" violates foreign key…» — так быть не
// должно НИГДЕ. Правило: на экран ошибка попадает ТОЛЬКО через
// errorText(e, запасная фраза). Наши собственные тексты проходят как
// есть; известные технические — понятной фразой; незнакомые — запасной
// фразой экрана, а оригинал уходит в журнал (console.log).
import { getLanguage, t } from "./i18nService";
import { STRINGS } from "./translations";

let ownEnglish: Set<string> | null = null;

// Наш ли это текст: русский/карачаевский или строка из словаря.
function isOwnText(message: string): boolean {
  const cyrillic = (message.match(/[а-яё]/gi) || []).length;
  const latin = (message.match(/[a-z]/gi) || []).length;
  if (cyrillic > latin) return true;
  if (getLanguage() !== "en") return false;
  if (!ownEnglish) {
    ownEnglish = new Set(
      Object.values(STRINGS)
        .map((entry) => entry.en)
        .filter((text): text is string => !!text),
    );
  }
  return ownEnglish.has(message);
}

// Порядок важен: сверху — более точные признаки.
const KNOWN: [RegExp, string][] = [
  [/network request failed|failed to fetch|network ?error|load failed|timed? ?out|aborted|connection|gateway|service unavailable/, "err.network"],
  [/foreign key.*help_post|help_posts?.*foreign key/, "err.postGone"],
  [/foreign key/, "err.gone"],
  [/jwt expired|refresh token|session missing|session_not_found|not authenticated|invalid jwt/, "err.session"],
  [/row-level security|permission denied|not allowed|not authorized|forbidden|unauthorized/, "err.noAccess"],
  [/duplicate key|already exists/, "err.duplicate"],
  [/rate limit|too many|only request this after/, "err.tooMany"],
  [/too large|maximum allowed size|value too long|payload/, "err.tooBig"],
  [/no\) rows|no rows|cannot coerce|not found/, "err.gone"],
];

export function errorText(error: unknown, fallback: string): string {
  const message =
    typeof error === "string"
      ? error
      : String((error as { message?: unknown } | null)?.message ?? "");
  const text = message.trim();
  if (!text) return fallback;
  if (isOwnText(text)) return text;

  console.log("Техническая ошибка (человеку показана понятная):", text);
  const raw = text.toLowerCase();
  const known = KNOWN.find(([pattern]) => pattern.test(raw));
  return known ? t(known[1]) : fallback;
}

export function normalizeErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === 'string') {
    return error;
  }

  return t("err.unknown");
}

export function translateAuthError(error: unknown): string {
  const message = normalizeErrorMessage(error);
  const raw = message.toLowerCase().trim();

  if (
    raw.includes('user already registered') ||
    raw.includes('already been registered') ||
    raw.includes('email address is already registered')
  ) {
    return t("err.emailExists");
  }

  if (
    raw.includes('invalid login credentials') ||
    raw.includes('invalid credentials')
  ) {
    return t("err.badCredentials");
  }

  if (
    raw.includes('email not confirmed') ||
    raw.includes('confirm your email')
  ) {
    return t("err.confirmEmail");
  }

  if (
    raw.includes('invalid email') ||
    raw.includes('email format is invalid')
  ) {
    return t("err.badEmail");
  }

  if (
    raw.includes('password should be at least') ||
    raw.includes('password is too weak') ||
    raw.includes('weak password')
  ) {
    return t("pass.error.weak");
  }

  if (
    raw.includes('network request failed') ||
    raw.includes('network error') ||
    raw.includes('failed to fetch')
  ) {
    return t("err.network");
  }

  if (
    raw.includes('signup is disabled') ||
    raw.includes('signups not allowed')
  ) {
    return t("err.signupDisabled");
  }

  return errorText(message, t("err.auth"));
}

export function translateInviteError(error: unknown): string {
  const message = normalizeErrorMessage(error);
  const raw = message.toLowerCase().trim();

  if (
    raw.includes('инвайт не найден') ||
    raw.includes('invite not found')
  ) {
    return t("err.inviteNotFound");
  }

  if (
    raw.includes('инвайт уже использован') ||
    raw.includes('invite already used')
  ) {
    return t("err.inviteUsed");
  }

  if (
    raw.includes('инвайт недействителен') ||
    raw.includes('invite is invalid') ||
    raw.includes('invite invalid')
  ) {
    return t("err.inviteInvalid");
  }

  if (
    raw.includes('row-level security') ||
    raw.includes('permission denied') ||
    raw.includes('not allowed')
  ) {
    return t("err.inviteNoAccess");
  }

  return errorText(message, t("err.inviteCheck"));
}