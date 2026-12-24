import { supabase } from "../lib/supabase";

// Вход (25.12.2026 — «пишет, что пароль неверный, а он верный»).
// Почту чистим так же, как при регистрации: без пробелов по краям и
// маленькими буквами. Клавиатура телефона при выборе подсказки дописывает
// к почте пробел («ivan@mail.ru »), а при регистрации он срезался — и
// вход с тем же адресом не находил человека.
// Пароль сперва пробуем ровно как набран; если не подошёл и по краям
// были пробелы (менеджер паролей, подсказка) — пробуем без них.
export async function signInUser(email: string, password: string) {
  const cleanEmail = email.trim().toLowerCase();

  let { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });

  const trimmed = password.trim();
  if (error && trimmed && trimmed !== password) {
    const retry = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: trimmed,
    });
    if (!retry.error) {
      data = retry.data;
      error = null;
    }
  }

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function signOutUser() {
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw new Error(error.message);
  }
}

export async function getCurrentAuthUser() {
  const { data, error } = await supabase.auth.getUser();

  if (error) {
    throw new Error(error.message);
  }

  return data.user;
}

export async function getCurrentProfile() {
  const user = await getCurrentAuthUser();

  if (!user) return null;

  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return data ?? null;
}
