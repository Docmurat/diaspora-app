// Открыть документ-вложение (23.12.2026). На сайте — новая вкладка. В
// приложении — встроенный браузер поверх приложения (Chrome Custom Tab
// / Safari View), а не отдельный внешний браузер: закрыл — и ты снова
// в «Минги-Тау». Если встроенный не открылся — как раньше, системой.

import * as WebBrowser from "expo-web-browser";
import { Linking, Platform } from "react-native";

export async function openDocument(url?: string | null): Promise<void> {
  if (!url) return;

  if (Platform.OS === "web") {
    (window as any).open(url, "_blank");
    return;
  }

  try {
    await WebBrowser.openBrowserAsync(url, {
      toolbarColor: "#FFFFFF",
      controlsColor: "#3F6B5B",
      showTitle: true,
    });
  } catch (e) {
    console.log("Встроенный браузер не открылся, открываю системой:", e);
    Linking.openURL(url).catch(() => {});
  }
}
