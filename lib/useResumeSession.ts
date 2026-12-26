// САЙТ: запомненный вход на страницах «Вход» и «Приветствие»
// (26.12.2026).
//
// Значок на экране «Домой» iPhone открывает ту страницу, с которой его
// добавили, — часто это /login. Страница входа не смотрела, вошёл ли уже
// человек, и каждый запуск просила почту и пароль, хотя вход был цел.
// Теперь, если приложение ОТКРЫЛОСЬ сразу на такой странице и вход есть,
// ведём на «/» — дальше маршрут решает app/index.tsx.
// Проверка одна за запуск: иначе приветствие и «/» могли бы гонять
// человека по кругу (вход есть, а анкеты нет).
//
// Возвращает true, пока проверяет, — экран в это время пустой.

import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Platform } from "react-native";

import { withTimeout } from "./offline";
import { supabase } from "./supabase";

const GUEST_PAGES = ["/login", "/welcome"];

let pending =
  Platform.OS === "web" &&
  typeof window !== "undefined" &&
  GUEST_PAGES.includes(window.location.pathname.replace(/\/+$/, ""));

export function useResumeSession(): boolean {
  const [checking, setChecking] = useState(pending);

  useEffect(() => {
    if (!checking) return;
    pending = false;
    let alive = true;

    withTimeout(supabase.auth.getSession(), 5000)
      .then(({ data, error }) => {
        if (!alive) return;
        // Ошибка — «вход есть, но без сети его не продлить»: тоже на «/».
        if (data?.session || error) router.replace("/");
        else setChecking(false);
      })
      .catch(() => {
        // Не дождались — «/» разберётся сам (умеет работать без сети).
        if (alive) router.replace("/");
      });

    return () => {
      alive = false;
    };
    // Один раз при открытии.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return checking;
}
