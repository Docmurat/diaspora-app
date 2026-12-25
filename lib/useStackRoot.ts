// Кнопка «Назад» телефона: с «корневых» экранов — на рабочий стол
// (25.12.2026).
//
// Раньше после входа под вкладками оставалось приветствие (приветствие →
// вход → вкладки), и «Назад» выбрасывала вошедшего человека на страницу
// входа. Теперь корневой экран при открытии убирает из-под себя лишнее:
//   • "auth" — вкладки приложения: убираем только экраны входа и
//     регистрации (остальное, например «Уведомления», остаётся);
//   • "all"  — приветствие, ожидание одобрения, «доступ ограничен»,
//     «профиль удалён», заставка: под ними не должно быть ничего (после
//     выхода из аккаунта «Назад» не должна возвращать внутрь).
// Сам экран при этом не перерисовывается. На сайте не вмешиваемся: там
// «Назад» — это история браузера.

import { useNavigation } from "expo-router";
import { useEffect } from "react";
import { Platform } from "react-native";

const AUTH_SCREENS = new Set([
  "index",
  "welcome",
  "login",
  "forgot-password",
  "register",
  "splash",
  "invite",
  "request-invite",
  "pending-approval",
  "access-restricted",
  "profile-deleted",
]);

type StackState = {
  key: string;
  type?: string;
  index: number;
  routes: { key: string; name: string }[];
};

// Что должно остаться в стопке. null — менять нечего.
export function pruneStack(
  state: StackState,
  mode: "auth" | "all",
): StackState | null {
  const current = state.routes[state.index];
  const routes = state.routes.filter(
    (route, i) =>
      i >= state.index || (mode === "auth" && !AUTH_SCREENS.has(route.name)),
  );
  if (routes.length === state.routes.length) return null;
  return {
    ...state,
    routes,
    index: routes.findIndex((route) => route.key === current.key),
  };
}

export function useStackRoot(mode: "auth" | "all") {
  const navigation = useNavigation();

  useEffect(() => {
    if (Platform.OS === "web") return;
    try {
      const state = navigation.getState() as unknown as StackState | undefined;
      if (!state || state.type !== "stack") return;
      const next = pruneStack(state, mode);
      if (next) {
        navigation.dispatch({
          type: "RESET",
          payload: next,
          target: state.key,
        } as any);
      }
    } catch {
      // не вышло — «Назад» поведёт себя по-старому, экран не страдает
    }
    // Один раз при открытии экрана.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
