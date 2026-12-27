// ЭФФЕКТ ГОЛОГРАММЫ (27.12.2026): включён или нет.
// Переключатель — в Настройках у всех, по умолчанию ВЫКЛЮЧЕН (решение
// владельца). Хранится как тема: телефон — файл, сайт — localStorage.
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

/** Читается один раз при запуске, как тема: смена — через перезапуск.
 *  Пока выключено, переливы в приложении вообще не создаются. */
export const holoOn = read();

export function saveHolo(next: boolean): boolean {
  try {
    const value = next ? "on" : "off";
    if (Platform.OS === "web") window.localStorage.setItem(WEB_KEY, value);
    else shimmerFile().write(value);
    return true;
  } catch (e) {
    console.log("Голограмма: выбор не сохранился:", e);
    return false;
  }
}

/** Сайт на iPhone отдаёт наклон только с разрешения человека, и спросить
 *  можно только по нажатию. Остальным устройствам это не нужно. */
export async function askTiltPermission(): Promise<void> {
  if (Platform.OS !== "web" || typeof window === "undefined") return;
  try {
    await (window as any).DeviceOrientationEvent?.requestPermission?.();
  } catch {
    // не разрешили — линии просто останутся неподвижными
  }
}
