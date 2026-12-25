// Скопировать текст и показать внизу «Скопировано» (26.12.2026).
// Плашка одна на всё приложение — components/CopyToast.tsx.

import * as Clipboard from "expo-clipboard";

type Listener = (ok: boolean) => void;
const listeners = new Set<Listener>();

export function onCopied(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function copyText(text?: string | null): Promise<void> {
  const value = (text || "").trim();
  if (!value) return;
  let ok = true;
  try {
    await Clipboard.setStringAsync(value);
  } catch {
    ok = false;
  }
  listeners.forEach((fn) => fn(ok));
}
