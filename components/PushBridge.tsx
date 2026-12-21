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
// ПРИЛОЖЕНИЕ (services/nativePushService.ts): те же 1–3.
// • Версия из RuStore: нажатие на пуш открывает приложение глубокой
//   ссылкой diasporaapp://… (её кладёт почтальон send-push), экран
//   открывает сам expo-router.
// • Версия из Google Play (Веха 78): пуш показывает expo-notifications,
//   ссылку отдаёт нам — переходим сами (5). Если приложение было
//   ЗАКРЫТО, ссылку держим, пока стартовая проверка (app/index → splash)
//   не довела человека до вкладок, — иначе она перебила бы наш переход.

import { router, useSegments } from "expo-router";
import { useEffect, useRef } from "react";
import { Platform } from "react-native";

import { supabase } from "../lib/supabase";
import { useLanguage } from "../services/i18nService";
import {
  dropNativePushOnLogout,
  getLaunchPushLink,
  isNativePushAvailable,
  subscribeNativePushOpen,
  syncNativePush,
} from "../services/nativePushService";
import {
  dropPushOnLogout,
  isPushSupported,
  syncPushSubscription,
} from "../services/pushService";

export default function PushBridge() {
  const lang = useLanguage();
  const segments = useSegments();

  // (5) Нажатие на пуш Google. readyRef — человек уже дошёл до вкладок
  // в этом запуске; pendingRef — ссылка, ждущая этого момента.
  const readyRef = useRef(false);
  const pendingRef = useRef<string | null>(null);

  useEffect(() => {
    if (segments[0] !== "(tabs)") return;
    readyRef.current = true;
    const link = pendingRef.current;
    if (link) {
      pendingRef.current = null;
      router.push(link as any);
    }
  }, [segments]);

  useEffect(() => {
    if (Platform.OS !== "android") return;

    const open = (link: string) => {
      if (readyRef.current) router.push(link as any);
      else pendingRef.current = link;
    };

    let alive = true;
    getLaunchPushLink().then((link) => {
      if (alive && link) open(link);
    });
    const unsubscribe = subscribeNativePushOpen(open);

    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);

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
