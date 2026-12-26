// МЕСТО РАБОТЫ (Веха 85): до трёх, у каждого — название и СВОЙ город.
// База: users.workplaces = [{org, city}], пусто — не указано.
// Поле необязательное везде. Подсказок к названию нет (решение
// владельца), к городу — есть.

import { useEffect } from "react";
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import {
  canonicalCity,
  geoKey,
  loadCommunityCities,
  suggestCities,
} from "../lib/geo";
import { t, useLanguage } from "../services/i18nService";
import SuggestField from "./SuggestField";

export type Workplace = { org: string; city: string };
export const MAX_WORKPLACES = 3;

const tidy = (value: string) => value.trim().replace(/\s+/g, " ");

// Из базы → для показа и формы.
export function parseWorkplaces(value: unknown): Workplace[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item: any) => ({
      org: String(item?.org || ""),
      city: String(item?.city || ""),
    }))
    .filter((item) => item.org);
}

// Форма → база. Строка без названия (город подставился сам) — не в счёт.
export function cleanWorkplaces(places: Workplace[]): Workplace[] | null {
  const filled = places
    .map((item) => ({ org: tidy(item.org), city: canonicalCity(item.city) }))
    .filter((item) => item.org);
  return filled.length > 0 ? filled.slice(0, MAX_WORKPLACES) : null;
}

// Что не так — текст ошибки или null. Пусто — тоже хорошо.
export function workplacesProblem(places: Workplace[]): string | null {
  const letters = (value: string) =>
    new Set(value.toLowerCase().replace(/[^a-zа-яё0-9]/g, "")).size;
  for (const item of cleanWorkplaces(places) || []) {
    if (letters(item.org) < 2) return t("work.error.org");
    if (letters(item.city) < 2) return t("work.error.city");
  }
  return null;
}

// «Клиника Шифа» или «Клиника Шифа · Черкесск». Город пишем, только
// если он не совпадает с единственным городом, где человек живёт.
export function formatWorkplace(
  place: Workplace,
  homeCity?: string | null,
): string {
  const home = String(homeCity || "")
    .split(",")
    .map((city) => city.trim())
    .filter(Boolean);
  const same = home.length === 1 && geoKey(home[0]) === geoKey(place.city);
  return same || !place.city ? place.org : `${place.org} · ${place.city}`;
}

export function WorkplaceFields({
  places,
  onChange,
  homeCity,
}: {
  places: Workplace[];
  onChange: (next: Workplace[]) => void;
  homeCity: string; // подставляется в новое место
}) {
  useLanguage();
  useEffect(() => {
    loadCommunityCities();
  }, []);

  const rows = places.length > 0 ? places : [{ org: "", city: homeCity }];
  const update = (index: number, part: Partial<Workplace>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...part } : row)));

  return (
    <View>
      {rows.map((row, index) => (
        <View key={index}>
          {(index > 0 || !!row.org) && (
            <View style={styles.head}>
              <Text style={styles.label}>
                {t("work.label")}
                {rows.length > 1 ? ` ${index + 1}` : ""}
              </Text>
              <TouchableOpacity
                onPress={() => onChange(rows.filter((_, i) => i !== index))}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                activeOpacity={0.8}
              >
                <Text style={styles.remove}>{t("work.remove")}</Text>
              </TouchableOpacity>
            </View>
          )}

          <TextInput
            placeholder={t("work.ph.org")}
            placeholderTextColor="#8FA79A"
            style={styles.input}
            value={row.org}
            maxLength={120}
            onChangeText={(org) => update(index, { org })}
          />
          <SuggestField
            placeholder={t("work.ph.city")}
            value={row.city}
            onChange={(city) => update(index, { city })}
            onLeave={(city) => canonicalCity(city)}
            suggest={(text) => suggestCities(text)}
          />
        </View>
      ))}

      {rows.length < MAX_WORKPLACES && !!rows[rows.length - 1].org.trim() && (
        <TouchableOpacity
          onPress={() => onChange([...rows, { org: "", city: homeCity }])}
          activeOpacity={0.8}
          style={styles.add}
        >
          <Text style={styles.addText}>{t("work.add")}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 52,
    borderWidth: 0.75,
    borderColor: "rgba(93,140,120,0.45)",
    borderRadius: 16,
    paddingHorizontal: 16,
    marginBottom: 12,
    backgroundColor: "rgba(255,255,255,0.95)",
    fontSize: 15.5,
    color: "#2F4A3C",
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : {}),
  },

  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
    marginBottom: 8,
    paddingHorizontal: 4,
  },

  label: {
    fontSize: 10.5,
    fontWeight: "600",
    letterSpacing: 1.2,
    color: "#719686",
  },

  remove: {
    fontSize: 13,
    color: "#7E988B",
    textDecorationLine: "underline",
  },

  add: {
    alignSelf: "flex-start",
    marginTop: -2,
    marginBottom: 14,
    paddingHorizontal: 4,
  },

  addText: { fontSize: 13.5, fontWeight: "600", color: "#3F6B5B" },
});
