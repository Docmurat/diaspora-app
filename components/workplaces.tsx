// МЕСТО РАБОТЫ (Веха 85): до трёх, у каждого — название и СВОЙ город.
// База: users.workplaces = [{org, city}], пусто — не указано.
// Поле необязательное везде. Подсказок к названию нет (решение
// владельца). Город выбирают кнопкой из городов анкеты, а кто работает
// удалённо — нажимает «Другой город» и вписывает его с подсказками
// (Веха 86): в «Где можно меня найти?» такой город не попадает.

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
import { C } from "../lib/theme";
import { HoloEdge } from "./Shimmer";

export type Workplace = { org: string; city: string };
// В форме: other — город не из анкеты («Другой город»).
export type WorkplaceRow = Workplace & { other?: boolean };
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

// База → форма. Город, которого нет среди городов анкеты, — «другой».
export function workplacesForForm(
  value: unknown,
  profileCity?: string | null,
): WorkplaceRow[] {
  const cities = String(profileCity || "")
    .split(",")
    .map(geoKey);
  return parseWorkplaces(value).map((item) => ({
    ...item,
    other: !!item.city && !cities.includes(geoKey(item.city)),
  }));
}

// Город места работы. Другой — как вписали; в анкете один город — он и
// есть; выбранный город из анкеты убрали — пусто, выбрать снова.
function pickCity(row: WorkplaceRow, cities: string[]): string {
  if (row.other) return canonicalCity(row.city);
  if (cities.length === 1) return cities[0];
  return cities.find((item) => geoKey(item) === geoKey(row.city)) ?? "";
}

// Форма → база. Строка без названия — не в счёт.
export function cleanWorkplaces(
  places: WorkplaceRow[],
  cities: string[],
): Workplace[] | null {
  const filled = places
    .map((item) => ({ org: tidy(item.org), city: pickCity(item, cities) }))
    .filter((item) => item.org);
  return filled.length > 0 ? filled.slice(0, MAX_WORKPLACES) : null;
}

// Что не так — текст ошибки или null. Пусто — тоже хорошо.
export function workplacesProblem(
  places: WorkplaceRow[],
  cities: string[],
): string | null {
  const letters = (value: string) =>
    new Set(value.toLowerCase().replace(/[^a-zа-яё0-9]/g, "")).size;
  for (const item of cleanWorkplaces(places, cities) || []) {
    if (letters(item.org) < 2) return t("work.error.org");
    if (letters(item.city) < 2) return t("work.error.city");
  }
  return null;
}

// Для раскрытого профиля: «Клиника Шифа · Черкесск». Город не пишем, если
// он у человека один и тот же — он уже стоит строкой выше, в «Где можно
// меня найти?». В списке людей — только названия (решения 26.12.2026).
export function formatWorkplace(
  place: Workplace,
  profileCity?: string | null,
): string {
  const cities = String(profileCity || "")
    .split(",")
    .map((city) => city.trim())
    .filter(Boolean);
  const same = cities.length === 1 && geoKey(cities[0]) === geoKey(place.city);
  return same || !place.city ? place.org : `${place.org} · ${place.city}`;
}

export function WorkplaceFields({
  places,
  onChange,
  cities,
  student = false,
}: {
  places: WorkplaceRow[];
  onChange: (next: WorkplaceRow[]) => void;
  cities: string[]; // города из анкеты (formCities)
  student?: boolean; // студенту — «место учёбы или работы»
}) {
  useLanguage();
  useEffect(() => {
    loadCommunityCities();
  }, []);

  const rows: WorkplaceRow[] = places.length > 0 ? places : [{ org: "", city: "" }];
  const update = (index: number, part: Partial<WorkplaceRow>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...part } : row)));

  return (
    <View>
      {rows.map((row, index) => (
        <View key={index}>
          {(index > 0 || !!row.org) && (
            <View style={styles.head}>
              <Text style={styles.label}>
                {t(student ? "work.labelStudent" : "work.label")}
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
            placeholder={t(student ? "work.ph.orgStudent" : "work.ph.org")}
            placeholderTextColor={C.placeholder}
            style={styles.input}
            value={row.org}
            maxLength={120}
            onChangeText={(org) => update(index, { org })}
          />
          {!!row.org.trim() && (
            <View style={styles.cityBlock}>
              <Text style={styles.cityLabel}>{t("work.cityPick")}</Text>
              <View style={styles.chips}>
                {cities.map((city) => {
                  const chosen =
                    !row.other && pickCity(row, cities) === city;
                  return (
                    <TouchableOpacity
                      key={city}
                      activeOpacity={0.8}
                      onPress={() => update(index, { city, other: false })}
                      style={[styles.chip, chosen && styles.chipChosen]}
                    >
                      <HoloEdge of={[styles.chip, chosen && styles.chipChosen]} />
                      <Text
                        style={[
                          styles.chipText,
                          chosen && styles.chipTextChosen,
                        ]}
                      >
                        {city}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => {
                    if (!row.other) update(index, { city: "", other: true });
                  }}
                  style={[styles.chip, row.other && styles.chipChosen]}
                >
                  <HoloEdge of={[styles.chip, row.other && styles.chipChosen]} />
                  <Text
                    style={[
                      styles.chipText,
                      row.other && styles.chipTextChosen,
                    ]}
                  >
                    {t("work.otherCity")}
                  </Text>
                </TouchableOpacity>
              </View>

              {row.other ? (
                <View style={styles.otherField}>
                  <SuggestField
                    placeholder={t("work.ph.city")}
                    value={row.city}
                    onChange={(city) => update(index, { city })}
                    onLeave={(city) => canonicalCity(city)}
                    suggest={(text) => suggestCities(text)}
                  />
                </View>
              ) : (
                <Text style={styles.hint}>{t("work.remoteHint")}</Text>
              )}
            </View>
          )}
        </View>
      ))}

      {rows.length < MAX_WORKPLACES && !!rows[rows.length - 1].org.trim() && (
        <TouchableOpacity
          onPress={() => onChange([...rows, { org: "", city: "" }])}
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
    borderColor: C.line45,
    borderRadius: 16,
    paddingHorizontal: 16,
    marginBottom: 12,
    backgroundColor: C.field,
    fontSize: 15.5,
    color: C.text,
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
    color: C.caption,
  },

  remove: {
    fontSize: 13,
    color: C.textMuted,
    textDecorationLine: "underline",
  },

  cityBlock: { marginTop: -2, marginBottom: 12, paddingHorizontal: 4 },
  cityLabel: { fontSize: 13, color: C.textMuted, marginBottom: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },

  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 0.75,
    borderColor: C.line45,
    backgroundColor: C.field,
  },

  chipChosen: { backgroundColor: C.accentSolid, borderColor: C.accentSolid },
  chipText: { fontSize: 14, color: C.textSoft },
  chipTextChosen: { color: C.onColor, fontWeight: "600" },

  hint: {
    fontSize: 12.5,
    lineHeight: 18,
    color: C.textMuted,
    marginTop: 8,
  },

  otherField: { marginTop: 10, marginHorizontal: -4 },

  add: {
    alignSelf: "flex-start",
    marginTop: -2,
    marginBottom: 14,
    paddingHorizontal: 4,
  },

  addText: { fontSize: 13.5, fontWeight: "600", color: C.title },
});
