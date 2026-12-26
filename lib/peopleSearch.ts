// Поиск по людям БЕЗ сервера: демо-витрина и список из памяти телефона,
// когда нет сети. Настоящий поиск — в базе (search_people, Веха 85).
// Правило то же: все слова — в одной «строчке» человека (дом или одно
// место работы). Сокращений здесь нет — для запасного поиска хватает.

import { parseWorkplaces } from "../components/workplaces";

const words = (value: string): string[] =>
  value
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/къ/g, "к")
    .replace(/гъ/g, "г")
    .replace(/(\d)([^\d\s])/g, "$1 $2")
    .replace(/([^\d\s])(\d)/g, "$1 $2")
    .replace(/[^a-zа-я0-9çğışöüәіңғүұқөһ]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);

export function searchLocally<T extends Record<string, any>>(
  people: T[],
  query: string,
): T[] {
  const asked = words(query);
  if (asked.length === 0) return people;

  return people.filter((p) => {
    const who = [p.first_name, p.last_name, p.category, p.profession].join(" ");
    const lines = [
      [who, p.city, p.country, p.bio].join(" "),
      ...parseWorkplaces(p.workplaces).map((w) =>
        [who, w.org, w.city].join(" "),
      ),
    ].map(words);

    return lines.some((line) =>
      asked.every((word) =>
        line.some((have) =>
          /^\d+$/.test(word) ? have === word : have.startsWith(word),
        ),
      ),
    );
  });
}
