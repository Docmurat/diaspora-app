// «Потяни вниз — обнови» (23.12.2026), как в Instagram и Telegram.
// Даёт готовый RefreshControl для ScrollView: крутилка фирменного цвета,
// пока идёт загрузка. На сайте (и на iPhone с экрана «Домой») жест свой —
// components/WebPullRefresh.tsx.

import { useCallback, useState } from "react";
import { Platform, RefreshControl } from "react-native";

import WebPullRefresh from "../components/WebPullRefresh";
import { C } from "./theme";

export function usePullRefresh(load: () => Promise<unknown> | void) {
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await load();
    } catch (e) {
      console.log("Обновление жестом не удалось:", e);
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  if (Platform.OS === "web") {
    return <WebPullRefresh refreshing={refreshing} onRefresh={onRefresh} />;
  }

  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      tintColor={C.accent}
      colors={[C.accent]}
      progressBackgroundColor={C.panel}
    />
  );
}
