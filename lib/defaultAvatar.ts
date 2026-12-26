// Картинка вместо фото, пока человек его не поставил: днём — светлый
// Эльбрус, в тёмных темах — ночной (Веха 89).
import { isDark } from "./theme";

export const defaultAvatar = isDark
  ? require("../assets/default-avatar-dark.jpg")
  : require("../assets/default-avatar.png");
