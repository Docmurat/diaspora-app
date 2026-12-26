// Локации «Минги-Тау»: человек может жить в нескольких странах и городах.
// Храним пары в существующих полях users.country и users.city списками
// через запятую В ОДИНАКОВОМ ПОРЯДКЕ: первая страна соответствует первому
// городу («Россия, Турция» + «Москва, Стамбул» = Москва (Россия) и
// Стамбул (Турция)). База не меняется, поиск по вхождению текста
// продолжает находить и по городу, и по стране. Порядок гарантирует
// интерфейс ввода (LocationFields) — руками эти поля никто не редактирует.
//
// Веха 85: страна — только из списка («РФ» → «Россия»), у города —
// подсказки, но можно вписать свой (lib/geo.ts).

import { useEffect } from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  canonicalCity,
  canonicalCountry,
  loadCommunityCities,
  suggestCities,
  suggestCountries,
} from "../lib/geo";
import { getLanguage, t, useLanguage } from "../services/i18nService";
import SuggestField from "./SuggestField";

export type LocationPair = { country: string; city: string };

function splitList(value?: string | null): string[] {
  return String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

// Поля из базы → пары. Если у старой записи городов больше, чем стран
// (или наоборот), недостающая страна берётся последней известной.
export function parseLocations(
  country?: string | null,
  city?: string | null,
): LocationPair[] {
  const countries = splitList(country);
  const cities = splitList(city);
  const length = Math.max(countries.length, cities.length, 1);

  const pairs: LocationPair[] = [];

  for (let i = 0; i < length; i++) {
    pairs.push({
      country: countries[i] ?? countries[countries.length - 1] ?? "",
      city: cities[i] ?? "",
    });
  }

  return pairs;
}

// Пустая пара: ничего не введено или только страна, которая подставилась
// сама из предыдущей строки, — в счёт не идёт.
const isBlank = (pair: LocationPair, i: number, all: LocationPair[]) =>
  !pair.city.trim() &&
  (!pair.country.trim() ||
    (i > 0 && pair.country.trim() === all[i - 1].country.trim()));

// Пары → два поля для сохранения в базу (пустые пары отбрасываются)
export function joinLocations(pairs: LocationPair[]): {
  country: string;
  city: string;
} {
  const filled = pairs
    .filter((pair, i) => !isBlank(pair, i, pairs))
    .map((pair) => {
      const country = canonicalCountry(pair.country) ?? pair.country.trim();
      return { country, city: canonicalCity(pair.city, country) };
    })
    .filter((pair) => pair.country || pair.city);

  return {
    country: filled.map((pair) => pair.country).join(", "),
    city: filled.map((pair) => pair.city).join(", "),
  };
}

// Проверка формы: есть хотя бы одна пара, и ни одна начатая пара
// не заполнена наполовину (город без страны или наоборот)
export function locationsValid(pairs: LocationPair[]): boolean {
  const touched = pairs.filter((pair, i) => !isBlank(pair, i, pairs));

  if (touched.length === 0) return false;

  return touched.every((pair) => pair.country.trim() && pair.city.trim());
}

// Красивый показ. Города одной страны — вместе, страна один раз в конце:
// «Черкесск · Москва (Россия) · Стамбул (Турция)» (решение 26.12.2026).
export function formatLocations(
  country?: string | null,
  city?: string | null,
): string {
  const groups = new Map<string, string[]>();
  for (const pair of parseLocations(country, city)) {
    if (!pair.country && !pair.city) continue;
    const cities = groups.get(pair.country) || [];
    if (pair.city && !cities.includes(pair.city)) cities.push(pair.city);
    groups.set(pair.country, cities);
  }

  return [...groups]
    .map(([name, cities]) => {
      if (cities.length === 0) return name;
      return name ? `${cities.join(" · ")} (${name})` : cities.join(" · ");
    })
    .join(" · ");
}

// Города из формы — для выбора города места работы (Веха 86).
export function formCities(pairs: LocationPair[]): string[] {
  return [
    ...new Set(
      pairs
        .map((pair) =>
          canonicalCity(pair.city, canonicalCountry(pair.country) ?? undefined),
        )
        .filter(Boolean),
    ),
  ];
}

// Первый (основной) город — для короткой подписи под именем
export function firstCity(city?: string | null): string {
  return splitList(city)[0] || "";
}

// Блок полей «Локации» для форм: пары «Страна + Город»,
// кнопка «Добавить», у дополнительных пар — «Убрать».
export function LocationFields({
  pairs,
  onChange,
}: {
  pairs: LocationPair[];
  onChange: (next: LocationPair[]) => void;
}) {
  useLanguage();
  const L = (ru: string, en: string) => (getLanguage() === "en" ? en : ru);
  useEffect(() => {
    loadCommunityCities(); // города, которые добавили участники
  }, []);

  const updatePair = (
    index: number,
    field: "country" | "city",
    value: string,
  ) => {
    onChange(
      pairs.map((pair, i) =>
        i === index ? { ...pair, [field]: value } : pair,
      ),
    );
  };

  const addPair = () => {
    // Чаще всего второй город — в той же стране.
    onChange([
      ...pairs,
      { country: pairs[pairs.length - 1]?.country || "", city: "" },
    ]);
  };

  const removePair = (index: number) => {
    onChange(pairs.filter((_, i) => i !== index));
  };

  return (
    <View>
      <Text style={s.title}>
        {L("ГОРОДА, ГДЕ Я ЖИВУ И РАБОТАЮ", "CITIES WHERE I LIVE AND WORK")}
      </Text>

      {pairs.map((pair, index) => (
        <View key={index}>
          {index > 0 && (
            <View style={s.pairHeader}>
              <Text style={s.pairLabel}>{L("ЕЩЁ ОДИН ГОРОД", "ANOTHER CITY")}</Text>

              <TouchableOpacity
                onPress={() => removePair(index)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                activeOpacity={0.8}
              >
                <Text style={s.removeText}>{t("work.remove")}</Text>
              </TouchableOpacity>
            </View>
          )}

          <SuggestField
            placeholder={L("Страна *", "Country *")}
            value={pair.country}
            onChange={(text) => updatePair(index, "country", text)}
            onLeave={(text) => canonicalCountry(text) ?? text}
            suggest={suggestCountries}
          />

          <SuggestField
            placeholder={L("Город *", "City *")}
            value={pair.city}
            onChange={(text) => updatePair(index, "city", text)}
            onLeave={(text) =>
              canonicalCity(text, canonicalCountry(pair.country) ?? undefined)
            }
            suggest={(text) =>
              suggestCities(text, canonicalCountry(pair.country) ?? undefined)
            }
          />
        </View>
      ))}

      <TouchableOpacity
        onPress={addPair}
        activeOpacity={0.8}
        style={s.addButton}
      >
        <Text style={s.addButtonText}>
          {L("＋ Добавить ещё город", "＋ Add another city")}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  title: {
    fontSize: 10.5,
    fontWeight: "600",
    letterSpacing: 1.2,
    color: "#719686",
    marginTop: 4,
    marginBottom: 8,
    paddingHorizontal: 4,
  },

  pairHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
    marginBottom: 8,
    paddingHorizontal: 4,
  },

  pairLabel: {
    fontSize: 10.5,
    fontWeight: "600",
    letterSpacing: 1.2,
    color: "#719686",
  },

  removeText: {
    fontSize: 13,
    color: "#96AC9E",
    textDecorationLine: "underline",
  },

  addButton: {
    alignSelf: "flex-start",
    marginTop: -2,
    marginBottom: 14,
    paddingHorizontal: 4,
  },

  addButtonText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: "#3F6B5B",
  },
});
