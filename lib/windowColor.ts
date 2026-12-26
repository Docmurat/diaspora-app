// Подложка окна ПОД экранами (Веха 89): без неё в тёмной теме между
// экранами и при запуске мелькал бы белый. Телефон помнит её сам.
import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

import { C, currentTheme } from "./theme";

export function paintWindow(color: string) {
  if (Platform.OS === "web") return;
  try {
    if (!requireOptionalNativeModule("ExpoSystemUI")) return;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const SystemUI = require("expo-system-ui");
    SystemUI.setBackgroundColorAsync(color).catch(() => {});
  } catch {
    // нет модуля — останется обычная подложка
  }
}

// При светлой теме ничего не трогаем: всё как было до тем.
export function paintWindowOnStart() {
  if (currentTheme !== "light") paintWindow(C.screen);
}
