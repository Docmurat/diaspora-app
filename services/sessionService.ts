import { supabase } from "../lib/supabase";

// Вход (25.12.2026 — «пишет, что пароль неверный, а он верный»).
//
// Почту чистим так же, как при регистрации: без пробелов по краям и
// маленькими буквами (подсказка клавиатуры дописывает пробел).
//
// Пароль сперва пробуем РОВНО как набран. Если не подошёл — ещё два
// безопасных варианта тех же букв:
//   • без пробелов по краям (менеджер паролей, подсказка);
//   • с другим регистром ПЕРВОЙ буквы. Клавиатура Android в приложении
//     сама делала первую букву пароля заглавной (у поля не было запрета),
//     а на сайте — нет. Кто зарегистрировался в приложении, а входит с
//     сайта (или наоборот), набирал «тот же» пароль — и получал отказ.
// Это не ослабляет защиту заметно: те же символы, одна буква — так же
// поступают крупные сервисы с Caps Lock.
function passwordVariants(password: string): string[] {
  const list = [password];
  const add = (v: string) => {
    if (v && !list.includes(v)) list.push(v);
  };
  const trimmed = password.trim();
  add(trimmed);
  for (const base of [password, trimmed]) {
    const first = base.charAt(0);
    const flipped =
      first === first.toUpperCase() ? first.toLowerCase() : first.toUpperCase();
    if (flipped !== first) add(flipped + base.slice(1));
  }
  return list.slice(0, 4);
}

export async function signInUser(email: string, password: string) {
  const cleanEmail = email.trim().toLowerCase();

  let firstError: Error | null = null;
  for (const variant of passwordVariants(password)) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: variant,
    });
    if (!error) return data;
    if (!firstError) firstError = new Error(error.message);
    // Пробуем другие варианты ТОЛЬКО при «неверная почта или пароль»;
    // при любой другой ошибке (нет сети, почта не подтверждена, слишком
    // много попыток) — сразу говорим о ней.
    if (!/invalid login credentials|invalid credentials/i.test(error.message)) {
      throw new Error(error.message);
    }
  }

  throw firstError || new Error("Invalid login credentials");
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
