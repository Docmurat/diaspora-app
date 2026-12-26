// Открыть документ-вложение (23.12.2026). На сайте — новая вкладка. В
// приложении — встроенный браузер поверх приложения (Chrome Custom Tab
// / Safari View), а не отдельный внешний браузер: закрыл — и ты снова
// в «Минги-Тау». Если встроенный не открылся — как раньше, системой.

import * as WebBrowser from "expo-web-browser";
import { Linking, Platform } from "react-native";
import { C } from "./theme";

// name — настоящее имя документа: файл сохранится под ним, а не под
// служебным набором цифр (26.12.2026).
export async function openDocument(
  link?: string | null,
  name?: string | null,
): Promise<void> {
  if (!link) return;
  const url = name
    ? `${link}${link.includes("?") ? "&" : "?"}download=${encodeURIComponent(name)}`
    : link;

  if (Platform.OS === "web") {
    (window as any).open(url, "_blank");
    return;
  }

  try {
    await WebBrowser.openBrowserAsync(url, {
      toolbarColor: C.browserBar,
      controlsColor: C.browserControls,
      showTitle: true,
    });
  } catch (e) {
    console.log("Встроенный браузер не открылся, открываю системой:", e);
    Linking.openURL(url).catch(() => {});
  }
}
