// ИСТОРИИ ПРИ ПЕРВОМ ОТКРЫТИИ ВКЛАДКИ (28.12.2026): какие человек уже закрыл.
// Истории Поиска и Стены показываются один раз на этом телефоне (в этом браузере);
// Настройки → «Показать подсказки снова» сбрасывает список.
// Окно — components/TabGuide.tsx.
import AsyncStorage from "@react-native-async-storage/async-storage";

import { withTimeout } from "./offline";

export type TabGuideKey = "index" | "help";

// ⚠️ Сменить v3 на v4 — подсказки ещё раз увидят ВСЕ участники.
const KEY = "mingi.tabGuides.v3";

// null — ещё не прочитано: окно ждёт, чтобы не мигнуть зря.
let seen: string[] | null = null;
let reading = false;
const listeners = new Set<() => void>();

function change(next: string[]) {
  seen = next;
  listeners.forEach((tell) => tell());
}

function save(next: string[]) {
  change(next);
  AsyncStorage.setItem(KEY, JSON.stringify(next)).catch((e) =>
    console.log("Подсказки: не сохранилось:", e),
  );
}

async function read() {
  if (seen || reading) return;
  reading = true;
  try {
    const saved = await withTimeout(AsyncStorage.getItem(KEY), 5000);
    const list = saved ? JSON.parse(saved) : [];
    if (!seen) change(Array.isArray(list) ? list : []);
  } catch {
    // Память недоступна — в этот раз без подсказок, экран важнее.
  } finally {
    reading = false;
  }
}

export function subscribeTabGuides(tell: () => void): () => void {
  listeners.add(tell);
  read();
  return () => {
    listeners.delete(tell);
  };
}

export const getSeenTabGuides = (): string[] | null => seen;

export function closeTabGuide(key: TabGuideKey): void {
  if (seen?.includes(key)) return;
  save([...(seen || []), key]);
}

export function resetTabGuides(): void {
  save([]);
}
