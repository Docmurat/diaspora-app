// Просмотр одного фото на весь экран внутри приложения (23.12.2026).
// Раньше фото из чата открывалось в браузере. Нажатие по фото или
// крестик — закрыть. На сайте — то же окно поверх страницы.

import { Ionicons } from "@expo/vector-icons";
import {
  Image,
  Modal,
  Platform,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  uri: string | null;
  onClose: () => void;
};

export default function PhotoFullscreen({ uri, onClose }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={!!uri}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={onClose}
          style={styles.fill}
        >
          {!!uri && (
            <Image
              source={{ uri }}
              style={{
                width,
                height: height - insets.top - insets.bottom - 80,
              }}
              resizeMode="contain"
            />
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.close, { top: insets.top + 10 }]}
          onPress={onClose}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Ionicons name="close" size={26} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.94)",
  },

  fill: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  close: {
    position: "absolute",
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as any) : {}),
  },
});
