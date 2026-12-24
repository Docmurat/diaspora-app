// Черновики сообщений (25.12.2026).
//
// Набрали текст, но не отправили, вышли из чата или из приложения —
// при возвращении текст на месте. Хранится на телефоне (на сайте — в
// браузере), отдельно для каждого собеседника и для каждого аккаунта.
// После отправки черновик стирается; при выходе из аккаунта стираются
// все (lib/offline.ts → clearChatDrafts).

import AsyncStorage from "@react-native-async-storage/async-storage";

import { getSessionUser } from "./authFast";

const DRAFT_PREFIX = "mingi.draft.v1:";
// Больше 4000 знаков черновик не держим — так длинно не пишут.
const MAX_DRAFT = 4000;

async function draftKey(otherUserId: string): Promise<string | null> {
  if (!otherUserId) return null;
  try {
    const {
      data: { user },
    } = await getSessionUser();
    return user?.id ? `${DRAFT_PREFIX}${user.id}:${otherUserId}` : null;
  } catch {
    return null;
  }
}

export async function readDraft(otherUserId: string): Promise<string> {
  try {
    const key = await draftKey(otherUserId);
    if (!key) return "";
    return (await AsyncStorage.getItem(key)) || "";
  } catch {
    return "";
  }
}

export async function saveDraft(
  otherUserId: string,
  text: string,
): Promise<void> {
  try {
    const key = await draftKey(otherUserId);
    if (!key) return;
    if (text.trim()) {
      await AsyncStorage.setItem(key, text.slice(0, MAX_DRAFT));
    } else {
      await AsyncStorage.removeItem(key);
    }
  } catch {
    // черновик — удобство, не беда
  }
}

export async function clearChatDrafts(): Promise<void> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const ours = keys.filter((k) => k.startsWith(DRAFT_PREFIX));
    if (ours.length > 0) await AsyncStorage.multiRemove(ours);
  } catch {
    // ничего страшного
  }
}
