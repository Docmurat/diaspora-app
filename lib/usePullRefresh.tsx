// «Потяни вниз — обнови» (23.12.2026), как в Instagram и Telegram.
// Даёт готовый RefreshControl для ScrollView: крутилка фирменного цвета,
// пока идёт загрузка. На сайте жеста нет — там работает обычное
// обновление страницы, вреда от RefreshControl нет.

import { useCallback, useState } from "react";
import { RefreshControl } from "react-native";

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

  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      tintColor="#69B78D"
      colors={["#69B78D"]}
      progressBackgroundColor="#FFFFFF"
    />
  );
}
