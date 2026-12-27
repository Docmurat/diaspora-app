import { Tabs } from "expo-router";
import { View } from "react-native";

import MingiTabBar from "../../components/MingiTabBar";
// Импорт нужен ради глобального отключения чёрной рамки фокуса в вебе
import "../../components/mingi";
import TabGuide from "../../components/TabGuide";
import { useStackRoot } from "../../lib/useStackRoot";

export default function TabLayout() {
  useStackRoot("auth"); // «Назад» телефона — на рабочий стол
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        tabBar={(props) => <MingiTabBar {...props} />}
        screenOptions={{ headerShown: false }}
      >
        <Tabs.Screen name="index" options={{ title: "Люди" }} />
        <Tabs.Screen name="help" options={{ title: "Помощь" }} />
        <Tabs.Screen name="knowledge" options={{ title: "Знания" }} />
        <Tabs.Screen name="chats" options={{ title: "Чаты" }} />

        {/* Профиль открывается по аватару вверху, кнопки в панели у него нет.
            Избранное переехало внутрь «Людей» переключателем «Все / Мои». */}
        <Tabs.Screen name="profile" options={{ href: null }} />
      </Tabs>
      {/* Истории при первом открытии Поиска и Стены (28.12.2026) */}
      <TabGuide />
    </View>
  );
}
