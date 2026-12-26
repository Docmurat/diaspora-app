// Точка входа. Порядок важен: lib/uiScale должен выполниться ДО первого
// StyleSheet.create любого экрана.
import "@expo/metro-runtime";
import "./lib/uiScale";
import "expo-router/entry";
