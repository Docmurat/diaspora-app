// Список людей и поиск — страницами, на сервере (Веха 85, 26.12.2026).
// Раньше приложение загружало ВСЕ анкеты и искало в телефоне: с ростом
// сообщества это начало бы тормозить. Теперь за раз приходит 30 анкет.
// Правила поиска — в базе: supabase/sql/veha85-workplaces.sql.

import type { Workplace } from "../components/workplaces";
import { getSessionUser } from "../lib/authFast";
import { supabase } from "../lib/supabase";

export type DirectoryUser = {
  id: string;
  email: string | null;
  first_name: string;
  last_name: string;
  birth_date: string | null;
  country: string | null;
  city: string | null;
  category: string | null;
  profession: string | null;
  workplaces?: Workplace[] | null;
  bio: string | null;
  telegram: string | null;
  extra_info: string | null;
  avatar_path: string | null;
  moderation_status: "pending" | "approved" | "rejected";
  role: "owner" | "moderator" | "user";
  is_blocked?: boolean;
  is_deleted?: boolean;
  created_at?: string;
  // 1 — подходит точно, 2 — «Возможно, подойдёт»
  match?: number;
};

export const PEOPLE_PAGE = 30;

export async function searchPeople(input: {
  query?: string;
  saved?: boolean;
  limit?: number;
  offset?: number;
}): Promise<{ total: number; items: DirectoryUser[] }> {
  const { data, error } = await supabase.rpc("search_people", {
    p_query: input.query || "",
    p_saved: !!input.saved,
    p_limit: input.limit ?? PEOPLE_PAGE,
    p_offset: input.offset ?? 0,
  });
  if (error) throw new Error(error.message);

  const result = (data || {}) as { total?: number; items?: any[] };
  return {
    total: result.total ?? 0,
    items: (result.items || []).map((item) => ({
      ...item,
      email: null,
      moderation_status: "approved",
      role: "user",
    })) as DirectoryUser[],
  };
}

export async function getMyFavoriteIds(): Promise<string[]> {
  const {
    data: { user },
  } = await getSessionUser();
  if (!user) return [];
  const { data, error } = await supabase
    .from("favorites")
    .select("favorite_user_id")
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  return (data || []).map((row: any) => row.favorite_user_id as string);
}
