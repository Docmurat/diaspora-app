// ЭКСПЕРИМЕНТ «Переливы при наклоне» (27.12.2026): включён или нет.
// По умолчанию ВЫКЛЮЧЕН у всех; переключатель в Настройках виден только
// основателю. Хранится как тема: телефон — файл, сайт — localStorage.
import { useSyncExternalStore } from "react";
import { Platform } from "react-native";

const WEB_KEY = "mingi-shimmer";

function shimmerFile() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { File, Paths } = require("expo-file-system");
  return new File(Paths.document, "ui-shimmer.txt");
}

function read(): boolean {
  try {
    if (Platform.OS === "web")
      return (
        typeof window !== "undefined" &&
        window.localStorage.getItem(WEB_KEY) === "on"
      );
    const file = shimmerFile();
    return file.exists && file.textSync().trim() === "on";
  } catch {
    return false;
  }
}

let on = read();
const listeners = new Set<() => void>();

export function setShimmer(next: boolean) {
  on = next;
  listeners.forEach((fn) => fn());
  try {
    const value = next ? "on" : "off";
    if (Platform.OS === "web") window.localStorage.setItem(WEB_KEY, value);
    else shimmerFile().write(value);
  } catch (e) {
    console.log("Переливы: выбор не сохранился:", e);
  }
}

export function useShimmerOn(): boolean {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => on,
    () => false,
  );
}
