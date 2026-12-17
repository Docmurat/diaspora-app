// Мост пушей (Веха 65, приложение — Веха 72). Живёт в корне
// приложения, ничего не рисует.
//
// САЙТ (Web Push, services/pushService.ts):
// 1) при старте и при входе тихо обновляет запись подписки в базе;
// 2) при смене языка в настройках переписывает язык подписки —
//    пуши начинают приходить на новом языке;
// 3) при выходе из аккаунта отключает подписку этого браузера;
// 4) принимает от public/sw.js просьбу «открой экран», когда человек
//    нажал на пуш при уже открытом сайте, — переходим без перезагрузки.
//
// ПРИЛОЖЕНИЕ (services/nativePushService.ts; сейчас — RuStore на Android):
// те же 1–3. Пункт 4 приложению не нужен: нажатие на пуш открывает
// приложение глубокой ссылкой diasporaapp://… (её кладёт почтальон
// send-push), и экран открывает сам expo-router.

import { router } from "expo-router";
import { useEffect } from "react";
import { Platform } from "react-native";

import { supabase } from "../lib/supabase";
import { useLanguage } from "../services/i18nService";
import {
  dropNativePushOnLogout,
  isNativePushAvailable,
  syncNativePush,
} from "../services/nativePushService";
import {
  dropPushOnLogout,
  isPushSupported,
  syncPushSubscription,
} from "../services/pushService";

export default function PushBridge() {
  const lang = useLanguage();

  // Смена языка (и первый запуск): обновляем язык подписки.
  useEffect(() => {
    if (Platform.OS === "web") {
      if (isPushSupported()) syncPushSubscription();
      return;
    }
    if (isNativePushAvailable()) syncNativePush();
  }, [lang]);

  // Приложение: вход/выход из аккаунта.
  useEffect(() => {
    if (Platform.OS === "web" || !isNativePushAvailable()) return;

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") syncNativePush();
      if (event === "SIGNED_OUT") dropNativePushOnLogout();
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Сайт: вход/выход и нажатие на пуш при открытом сайте.
  useEffect(() => {
    if (Platform.OS !== "web" || !isPushSupported()) return;

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") syncPushSubscription();
      if (event === "SIGNED_OUT") dropPushOnLogout();
    });

    // Нажатие на пуш при открытом сайте: sw.js просит перейти по ссылке.
    const onMessage = (e: MessageEvent) => {
      const link =
        e && e.data && e.data.type === "open-link" ? e.data.link : null;
      if (typeof link === "string" && link.startsWith("/")) {
        router.push(link as any);
      }
    };
    navigator.serviceWorker?.addEventListener("message", onMessage);

    return () => {
      authListener.subscription.unsubscribe();
      navigator.serviceWorker?.removeEventListener("message", onMessage);
    };
  }, []);

  return null;
}
