// Афиша (Веха 74) — мероприятия во вкладке «Знания», пилюля «Афиша».
// Таблица public.events: читают все участники, ведут основатель и
// модераторы (правила на сервере — supabase/sql/veha74-events.sql,
// проверка та же, что у Ресурсов: can_manage_resources()).
// Картинки — на полке «resources», в папке events/ (правила полки из
// Вехи 71 уже пускают туда тех же людей).
//
// Порядок: ближайшие сверху (по дате и времени). Прошедшие — с
// СЛЕДУЮЩЕГО дня после даты мероприятия — уходят в «Архив»: их экран
// показывает отдельно, по кнопке, тусклыми, новые сверху.
//
// Предложение мероприятия от участника — готовым конвейером
// «Обращения» (sendAppealMessage), как у Ресурсов.

import { decode } from "base64-arraybuffer";
import * as FileSystem from "expo-file-system/legacy";
import { Platform } from "react-native";

import { supabase } from "../lib/supabase";
import { sendAppealMessage } from "./moderationService";
import { getMyProfile } from "./profileService";
import { normalizeUrl } from "./resourcesService";
import { getSessionUser } from "../lib/authFast";
import type { PickedFile } from "./moderationFiles";

export type EventItem = {
  id: string;
  title: string;
  description: string;
  event_date: string; // «ГГГГ-ММ-ДД»
  event_time: string | null; // «ЧЧ:ММ» или null
  city: string;
  country: string;
  place: string | null;
  url: string | null;
  image_url: string | null;
};

const BUCKET = "resources";
const FOLDER = "events";
const FIELDS =
  "id, title, description, event_date, event_time, city, country, place, url, image_url";

export const EVENT_TITLE_MAX = 100;
export const EVENT_DESCRIPTION_MAX = 1500;
export const EVENT_CITY_MAX = 60;
export const EVENT_PLACE_MAX = 150;

let eventsCache: EventItem[] | null = null;

export function getCachedEvents(): EventItem[] | null {
  return eventsCache;
}

// ── Даты ─────────────────────────────────────────────────────────────

// Сегодня по часам телефона, «ГГГГ-ММ-ДД».
export function todayIso(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

// Прошло ли мероприятие: в день события оно ещё в списке, со
// следующего дня — в архиве.
export function isPastEvent(item: EventItem, today = todayIso()): boolean {
  return item.event_date < today;
}

// «15.01.2027» / «15.1.27» / «15 01 2027» → «2027-01-15». Иначе null.
export function parseDateInput(raw: string): string | null {
  const m = raw.trim().match(/^(\d{1,2})[.\-/ ](\d{1,2})[.\-/ ](\d{2}|\d{4})$/);
  if (!m) return null;

  const day = Number(m[1]);
  const month = Number(m[2]);
  let year = Number(m[3]);
  if (year < 100) year += 2000;

  const d = new Date(year, month - 1, day);
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month - 1 ||
    d.getDate() !== day
  ) {
    return null;
  }

  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

// «2027-01-15» → «15.01.2027» (для поля ввода при правке).
export function isoToInput(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

// «19:00», «9:5»? нет — только ЧЧ:ММ; «9:30» → «09:30». Пусто → "" ;
// неверно → null.
export function parseTimeInput(raw: string): string | null | "" {
  const text = raw.trim();
  if (!text) return "";
  const m = text.match(/^(\d{1,2})[:.](\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

// Маска поля времени, как у даты в анкете (formatBirthDateInput в
// store/user.ts): человек набирает цифры как угодно — «1930», «19 30»,
// «19.30» — поле само показывает «19:30».
export function formatTimeInput(input: string): string {
  const digits = input.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

const MONTHS_RU = [
  "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря",
];
const MONTHS_EN = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS_RU = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];
const WEEKDAYS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Дата для карточки: «15 января 2027, сб · 19:00» / «Sat, 15 January
// 2027 · 19:00». Карачаевский — пока по-русски (названий месяцев в
// словаре проекта нет).
export function formatEventDate(item: EventItem, lang: string): string {
  const [y, m, d] = item.event_date.split("-").map(Number);
  const wd = new Date(y, m - 1, d).getDay();
  const time = item.event_time ? ` · ${item.event_time}` : "";

  if (lang === "en") {
    return `${WEEKDAYS_EN[wd]}, ${d} ${MONTHS_EN[m - 1]} ${y}${time}`;
  }
  return `${d} ${MONTHS_RU[m - 1]} ${y}, ${WEEKDAYS_RU[wd]}${time}`;
}

// «Москва (Россия)»; без страны — просто город.
export function formatEventCity(item: EventItem): string {
  return item.country?.trim()
    ? `${item.city} (${item.country.trim()})`
    : item.city;
}

// ── Чтение ───────────────────────────────────────────────────────────

export async function getEvents(): Promise<EventItem[]> {
  const { data, error } = await supabase
    .from("events")
    .select(FIELDS)
    .order("event_date", { ascending: true })
    .order("event_time", { ascending: true, nullsFirst: true });

  if (error) throw new Error(error.message);

  eventsCache = (data || []) as EventItem[];
  return eventsCache;
}

export async function getEvent(id: string): Promise<EventItem | null> {
  const { data, error } = await supabase
    .from("events")
    .select(FIELDS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);

  return (data as EventItem) || null;
}

// ── Картинка (квадрат 512×512 из окна кадрирования) ──────────────────

export function isLocalImage(uri?: string | null): boolean {
  return !!uri && !/^https?:\/\//i.test(uri);
}

async function uploadEventImage(localUri: string): Promise<string> {
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const filePath = `${FOLDER}/${stamp}.jpg`;

  const body =
    Platform.OS === "web"
      ? await (await fetch(localUri)).blob()
      : decode(
          await FileSystem.readAsStringAsync(localUri, {
            encoding: "base64" as any,
          }),
        );

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(filePath, body, { contentType: "image/jpeg", upsert: false });

  if (error) throw new Error(error.message);

  return supabase.storage.from(BUCKET).getPublicUrl(filePath).data.publicUrl;
}

async function removeEventImage(imageUrl?: string | null): Promise<void> {
  try {
    if (!imageUrl) return;
    const marker = `/${BUCKET}/`;
    const at = imageUrl.lastIndexOf(marker);
    if (at < 0) return;
    const filePath = imageUrl.slice(at + marker.length).split("?")[0];
    if (!filePath) return;
    await supabase.storage.from(BUCKET).remove([filePath]);
  } catch (e) {
    console.log("Не удалось убрать картинку мероприятия:", e);
  }
}

// ── Запись (основатель и модераторы) ─────────────────────────────────

export type EventInput = {
  title: string;
  description: string;
  date: string; // как ввели: «15.01.2027»
  time: string; // «19:00» или пусто
  city: string;
  country: string;
  place: string;
  url: string; // пусто — без ссылки
  image?: string | null;
};

function checkInput(input: EventInput) {
  const title = input.title.trim();
  const description = input.description.trim();
  const city = input.city.trim();
  const eventDate = parseDateInput(input.date);
  const eventTime = parseTimeInput(input.time);
  const url = input.url.trim() ? normalizeUrl(input.url) : null;

  if (!title || !description) throw new Error("Заполните название и описание");
  if (!eventDate) throw new Error("Проверьте дату: нужна в виде 15.01.2027");
  if (eventTime === null) throw new Error("Проверьте время: нужно в виде 19:00");
  if (!city) throw new Error("Укажите город");
  if (input.url.trim() && !url) {
    throw new Error("Проверьте ссылку: нужен адрес сайта");
  }

  return {
    title: title.slice(0, EVENT_TITLE_MAX),
    description: description.slice(0, EVENT_DESCRIPTION_MAX),
    event_date: eventDate,
    event_time: eventTime || null,
    city: city.slice(0, EVENT_CITY_MAX),
    country: input.country.trim().slice(0, EVENT_CITY_MAX),
    place: input.place.trim().slice(0, EVENT_PLACE_MAX) || null,
    url,
  };
}

export async function createEvent(input: EventInput): Promise<void> {
  const row = checkInput(input);
  const {
    data: { user },
  } = await getSessionUser();

  const imageUrl = isLocalImage(input.image)
    ? await uploadEventImage(input.image as string)
    : null;

  const { error } = await supabase
    .from("events")
    .insert({ ...row, image_url: imageUrl, created_by: user?.id ?? null });

  if (error) {
    await removeEventImage(imageUrl);
    throw new Error(error.message);
  }
  eventsCache = null;
}

export async function updateEvent(id: string, input: EventInput): Promise<void> {
  const row = checkInput(input);

  const before = await getEvent(id);
  const oldImage = before?.image_url ?? null;

  const picked = input.image || null;
  const uploaded = isLocalImage(picked)
    ? await uploadEventImage(picked as string)
    : null;
  const imageUrl = uploaded || picked;

  // .select() — при отказе правил база молча меняет 0 строк.
  const { data, error } = await supabase
    .from("events")
    .update({
      ...row,
      image_url: imageUrl,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("id");

  if (error || !data || data.length === 0) {
    await removeEventImage(uploaded);
    throw new Error(
      error?.message || "Не удалось сохранить: база не приняла изменение",
    );
  }

  if (oldImage && oldImage !== imageUrl) await removeEventImage(oldImage);
  eventsCache = null;
}

export async function deleteEvent(id: string): Promise<void> {
  const before = await getEvent(id);

  const { data, error } = await supabase
    .from("events")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) throw new Error(error.message);
  if (!data || data.length === 0) {
    throw new Error("Не удалось удалить: база не приняла изменение");
  }

  await removeEventImage(before?.image_url);
  eventsCache = null;
}

// ── Предложение от участника ─────────────────────────────────────────
// Текст по-русски на любом языке приложения: его читают основатель и
// модераторы. Ошибки — тоже по-русски (экран сам их переводит, где
// нужно).
export async function suggestEvent(input: {
  title: string;
  date: string;
  city: string;
  place: string;
  url: string;
  comment: string;
  files?: PickedFile[];
}): Promise<void> {
  const title = input.title.trim();
  const city = input.city.trim();
  const comment = input.comment.trim();
  const place = input.place.trim();
  const url = input.url.trim() ? normalizeUrl(input.url) : null;

  if (!title || !city || !input.date.trim() || !comment) {
    throw new Error("Заполните обязательные поля");
  }
  if (input.url.trim() && !url) {
    throw new Error("Проверьте ссылку: нужен адрес сайта");
  }

  const me = await getMyProfile();
  if (!me?.id) throw new Error("Профиль не найден");

  const lines = ["Предложение мероприятия для раздела «Афиша».", ""];
  lines.push(`Название: ${title}`);
  lines.push(`Дата и время: ${input.date.trim()}`);
  lines.push(`Город: ${city}`);
  if (place) lines.push(`Место: ${place}`);
  if (url) lines.push(`Ссылка: ${url}`);
  lines.push("", comment);

  await sendAppealMessage(me.id, lines.join("\n"), input.files);
}
