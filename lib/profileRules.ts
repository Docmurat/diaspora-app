// Поля анкеты должны быть заполнены ПО СМЫСЛУ (26.12.2026): люди ставили
// в обязательных полях «-» или точку, и форма их пропускала.
// Считаем только буквы и цифры — тире, точки и пробелы не в счёт.
//
//   • профессия — от 3 букв: «гид», «врач», «няня», «швея» короче пяти,
//     поэтому порог 5 отсёк бы настоящие профессии;
//   • «чем могу быть полезен» — от 30 знаков (пара фраз);
//   • имя, фамилия, страна, город — от 2 букв («Ян», «Уфа»);
//   • телефон — от 10 цифр.
// Одна и та же буква подряд («ааа») словом не считается.

import type { LocationPair } from "../components/locations";
import { canonicalCountry } from "./geo";
import { getLanguage } from "../services/i18nService";

export const BIO_MIN = 30;
const PROFESSION_MIN = 3;

const lettersOf = (value: string) =>
  value.toLowerCase().replace(/[^a-zа-яёçğıöşüәіңғүұқөһ]/g, "");

// Отговорки вместо ответа.
const EXCUSES = new Set(
  "нет нету никто ничего никакая никакой незнаю потом тест test none no nothing qwerty йцукен".split(
    " ",
  ),
);

function hasLetters(value: string, min: number): boolean {
  const letters = lettersOf(value);
  if (EXCUSES.has(letters)) return false;
  return letters.length >= min && new Set(letters).size >= 2;
}

// Сколько знаков ещё не хватает в «Чем могу быть полезен» (0 — хватает).
export function bioLeft(value: string): number {
  const count = lettersOf(value).length + value.replace(/\D/g, "").length;
  // «аааааа…» ради счётчика — не рассказ.
  if (count >= BIO_MIN && new Set(lettersOf(value)).size < 6) return 1;
  return Math.max(0, BIO_MIN - count);
}

// Знаков хватает, но это одни и те же буквы («оооолллл»): просить
// «ещё 1 знак» бессмысленно — просим обычный текст (26.12.2026).
export function bioIsNoise(value: string): boolean {
  const count = lettersOf(value).length + value.replace(/\D/g, "").length;
  return count >= BIO_MIN && bioLeft(value) > 0;
}

type Fields = {
  firstName?: string;
  lastName?: string;
  phone?: string;
  locations?: LocationPair[];
  profession?: string;
  bio?: string;
};

// Первая проблема по порядку полей или null. Непереданные не проверяем.
// ⚠️ Переводы пока здесь; карачаевский — от владельца, потом в словарь.
export function profileProblem(fields: Fields): string | null {
  const L = (ru: string, en: string) => (getLanguage() === "en" ? en : ru);
  const { firstName, lastName, phone, locations, profession, bio } = fields;

  if (phone !== undefined && phone.replace(/\D/g, "").length < 10) {
    return L(
      "Проверьте номер телефона: нужен полный номер с кодом",
      "Check the phone number: enter it in full, with the code",
    );
  }
  if (firstName !== undefined && !hasLetters(firstName, 2)) {
    return L("Напишите настоящее имя", "Enter your real first name");
  }
  if (lastName !== undefined && !hasLetters(lastName, 2)) {
    return L("Напишите настоящую фамилию", "Enter your real last name");
  }
  if (
    locations !== undefined &&
    locations.some(
      (pair) =>
        (pair.country.trim() && !hasLetters(pair.country, 2)) ||
        (pair.city.trim() && !hasLetters(pair.city, 2)),
    )
  ) {
    return L(
      "Напишите страну и город словами, например: Россия, Черкесск",
      "Enter the country and city in words, e.g. Turkey, Istanbul",
    );
  }
  if (
    locations !== undefined &&
    locations.some(
      (pair) => pair.country.trim() && !canonicalCountry(pair.country),
    )
  ) {
    return L(
      "Выберите страну из подсказок: начните писать, например «Рос»",
      "Choose the country from the suggestions: start typing, e.g. “Tur”",
    );
  }
  if (profession !== undefined && !hasLetters(profession, PROFESSION_MIN)) {
    return L(
      "Напишите профессию словом, например: повар, врач, студент, пенсионер",
      "Enter your profession in words, e.g. cook, doctor, student, retired",
    );
  }
  if (bio !== undefined && bioIsNoise(bio)) {
    return L(
      "«Чем я могу быть полезен»: напишите обычными словами",
      "“How I can help”: please write in ordinary words",
    );
  }
  if (bio !== undefined && bioLeft(bio) > 0) {
    return L(
      "Расскажите чуть подробнее, чем вы можете быть полезны сообществу",
      "Tell us a little more about how you can help the community",
    );
  }
  return null;
}
