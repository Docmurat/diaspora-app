// Быстрое «кто я» (23.12.2026, ускорение).
//
// supabase.auth.getUser() каждый раз ходит на сервер (лишний запрос
// туда-обратно, ~0,1–0,5 с), а приложение вызывало его по нескольку раз
// на каждый экран — отсюда «думает долго». Для того, чтобы узнать свой
// id и почту, хватает сессии, которая уже лежит в телефоне
// (getSession — без сети; просроченную supabase сам продлит).
// Безопасность от этого не меняется: что кому можно, проверяет сервер
// по токену при каждом запросе (правила RLS).
//
// Ответ того же вида, что у getUser(): { data: { user }, error }.

import { supabase } from "./supabase";

export async function getSessionUser() {
  const { data, error } = await supabase.auth.getSession();
  return {
    data: { user: data.session?.user ?? null },
    error,
  };
}
