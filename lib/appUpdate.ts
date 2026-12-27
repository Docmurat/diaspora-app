// ОБНОВЛЕНИЕ ПРИЛОЖЕНИЯ ПО КНОПКЕ (28.12.2026) — общее для Настроек и
// экрана «Анкета на проверке». Только Android: сайт свеж сам по себе.
import { useState } from "react";
import { Platform } from "react-native";

import { withTimeout } from "./offline";

// expo-updates берём осторожно: на сайте и в Expo Go он не работает.
export function getUpdates(): typeof import("expo-updates") | null {
  if (Platform.OS === "web") return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const updates = require("expo-updates");
    return updates?.isEnabled ? updates : null;
  } catch {
    return null;
  }
}

export type UpdateState = "idle" | "checking" | "loading" | "latest" | "failed";

// Подпись под кнопкой. Участник видит только дату и время; mark — метка
// кода, её передают ТОЛЬКО для владельца (решение владельца 28.12.2026).
// ⚠️ Перевод пока здесь; карачаевский — от владельца, потом в словарь.
export function describeUpdate(
  state: UpdateState,
  lang: string,
  mark?: string,
): string {
  const L = (ru: string, en: string) => (lang === "en" ? en : ru);
  if (state === "checking") return L("Проверяем…", "Checking…");
  if (state === "loading") {
    return L(
      "Скачиваем. Приложение само перезапустится",
      "Downloading. The app will restart by itself",
    );
  }

  const updates = getUpdates();
  let version: string;
  if (!updates) {
    version = L("Режим проверки (Expo Go)", "Test mode (Expo Go)");
  } else if (updates.isEmbeddedLaunch || !updates.createdAt) {
    version = L("Версия из магазина", "Store version");
  } else {
    const d = updates.createdAt;
    const two = (n: number) => String(n).padStart(2, "0");
    const when = `${two(d.getDate())}.${two(d.getMonth() + 1)}, ${two(d.getHours())}:${two(d.getMinutes())}`;
    version = `${L("Обновление от", "Updated")} ${when}`;
  }
  if (mark) version = `${mark}. ${version}`;

  if (state === "latest") {
    return `${L("У вас последняя версия", "You have the latest version")}. ${version}`;
  }
  if (state === "failed") {
    const why = mark
      ? "Не удалось проверить — включите VPN и нажмите ещё раз"
      : L(
          "Не удалось проверить. Попробуйте позже или через другую сеть",
          "Couldn't check. Try again later or on another network",
        );
    return `${why}. ${version}`;
  }
  return version;
}

/** Состояние и нажатие: проверить, скачать, перезапустить. */
export function useAppUpdate() {
  const [state, setState] = useState<UpdateState>("idle");

  const run = async () => {
    if (state === "checking" || state === "loading") return;
    const updates = getUpdates();
    if (!updates) return;
    setState("checking");
    try {
      // Сервер обновлений может не отвечать — ждём не дольше 20 секунд.
      const found = await withTimeout(updates.checkForUpdateAsync(), 20000);
      if (!found.isAvailable) {
        setState("latest");
        return;
      }
      setState("loading");
      await withTimeout(updates.fetchUpdateAsync(), 120000);
      await updates.reloadAsync();
    } catch {
      setState("failed");
    }
  };

  return { state, run };
}
