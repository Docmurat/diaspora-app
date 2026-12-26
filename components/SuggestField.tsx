// Поле с подсказками под ним (Веха 85): страна, город.
// Нажали подсказку — подставилась; ушли из поля — написание приводится
// к правильному (onLeave).

import { useEffect, useRef, useState } from "react";
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function SuggestField({
  value,
  onChange,
  onLeave,
  placeholder,
  suggest,
  maxLength = 60,
}: {
  value: string;
  onChange: (value: string) => void;
  onLeave?: (value: string) => string;
  placeholder: string;
  suggest: (value: string) => string[];
  maxLength?: number;
}) {
  const [open, setOpen] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const latest = useRef(value);
  latest.current = value;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const options = open
    ? suggest(value).filter((item) => item !== value.trim())
    : [];

  return (
    <View style={styles.wrap}>
      <TextInput
        ref={inputRef}
        placeholder={placeholder}
        placeholderTextColor="#8FA79A"
        style={styles.input}
        value={value}
        maxLength={maxLength}
        autoCorrect={false}
        onFocus={() => {
          if (timer.current) clearTimeout(timer.current);
        }}
        onChangeText={(text) => {
          latest.current = text;
          onChange(text);
          setOpen(true);
        }}
        onBlur={() => {
          // Чуть ждём: на сайте поле теряет курсор раньше, чем
          // срабатывает нажатие на подсказку.
          timer.current = setTimeout(() => {
            setOpen(false);
            const text = latest.current;
            const tidy = onLeave ? onLeave(text) : text;
            if (tidy !== text) onChange(tidy);
          }, 180);
        }}
      />

      {options.length > 0 && (
        <View style={styles.box}>
          {options.map((item, index) => (
            <TouchableOpacity
              key={item}
              activeOpacity={0.7}
              style={[styles.option, index > 0 && styles.divider]}
              onPress={() => {
                latest.current = item;
                onChange(item);
                setOpen(false);
                inputRef.current?.blur();
              }}
            >
              <Text style={styles.optionText}>{item}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 12 },

  input: {
    minHeight: 52,
    borderWidth: 0.75,
    borderColor: "rgba(93,140,120,0.45)",
    borderRadius: 16,
    paddingHorizontal: 16,
    backgroundColor: "rgba(255,255,255,0.95)",
    fontSize: 15.5,
    color: "#2F4A3C",
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : {}),
  },

  box: {
    marginTop: 6,
    borderRadius: 14,
    borderWidth: 0.75,
    borderColor: "rgba(93,140,120,0.35)",
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
  },

  option: { paddingHorizontal: 16, paddingVertical: 12 },
  divider: { borderTopWidth: 0.75, borderTopColor: "rgba(93,140,120,0.18)" },
  optionText: { fontSize: 15, color: "#2F4A3C" },
});
