// ССЫЛКИ В ТЕКСТЕ — одно правило на всё приложение (26.12.2026).
//
// Находит адрес, как бы человек его ни написал: https://сайт.ru,
// www.сайт.ru, просто сайт.ru, сайт.рф/страница, t.me/имя, почту.
// «Голый» адрес узнаём по окончанию из списка TLDS — иначе ссылками
// становились бы «т.д», «файл.pdf» и слова без пробела после точки.
// Нет нужного окончания — добавить его в список.

const TLDS = new Set(
  (
    "ru рф su рус москва moscow spb tatar дети онлайн сайт орг ком " +
    "com net org info biz pro name online site store shop website space " +
    "club life world today blog live news media agency studio design art " +
    "app dev io ai me tv cc co link page tech cloud digital school academy " +
    "center clinic dental dentist doctor health care fit travel tours " +
    "restaurant cafe expert guru group company team vip top xyz fun " +
    "edu gov eu de uk us fr it es pt nl be ch at pl cz se no fi dk gr tr " +
    "ge am az by kz kg uz tj tm ua il ae sa eg jo cn jp kr in ca au br"
  ).split(" "),
);

// Эти окончания узнаём и с заглавной («Lucenta.Ru» — автозамена телефона).
const ANY_CASE = new Set(["ru", "рф", "com", "net", "org"]);

const L = "A-Za-zА-Яа-яЁё";
const FIND = new RegExp(
  [
    "https?:\\/\\/[^\\s]+",
    `[${L}0-9._%+-]{1,64}@[${L}0-9-]{1,63}(?:\\.[${L}0-9-]{1,63})+`,
    "@[A-Za-z0-9_]{4,32}",
    `(?:[${L}0-9][${L}0-9-]{0,62}\\.)+[${L}][${L}0-9-]{1,62}(?::\\d+)?(?:[/?#][^\\s]*)?`,
  ].join("|"),
  "gi",
);

export type TextPart = {
  text: string;
  url?: string; // есть — это ссылка
};

// Точка, скобка, кавычка в конце — это уже предложение, а не адрес.
function trimTail(value: string): string {
  let v = value;
  for (;;) {
    const last = v[v.length - 1];
    if (last && ".,!?;:»”\"'>]…".includes(last)) {
      v = v.slice(0, -1);
    } else if (last === ")" && !v.includes("(")) {
      v = v.slice(0, -1);
    } else {
      return v;
    }
  }
}

function toUrl(raw: string, handles: boolean): string | null {
  // «@имя» — Телеграм (только в анкете, см. handles).
  if (raw[0] === "@") return handles ? `https://t.me/${raw.slice(1)}` : null;
  if (/^https?:\/\//i.test(raw)) {
    return raw.replace(/^https?/i, (s) => s.toLowerCase());
  }
  if (raw.includes("@") && !/[/?#]/.test(raw)) return `mailto:${raw}`;

  const host = raw.split(/[/?#:]/)[0];
  const tld = host.slice(host.lastIndexOf(".") + 1);
  const isWww = /^www\./i.test(host);
  // «Конец.No» — забыли пробел, а не адрес: окончание пишут строчными
  // (или весь адрес заглавными).
  const caseOk =
    tld === tld.toLowerCase() ||
    host === host.toUpperCase() ||
    ANY_CASE.has(tld.toLowerCase());
  if (!isWww && (!caseOk || !TLDS.has(tld.toLowerCase()))) return null;
  return `https://${raw}`;
}

// handles — считать «@имя» ссылкой на Телеграм (анкеты).
export function splitLinks(text: string, handles = false): TextPart[] {
  const parts: TextPart[] = [];
  let from = 0;
  FIND.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = FIND.exec(text))) {
    const start = match.index;
    const raw = trimTail(match[0]);
    // Кусок чужого слова (@имя.ru, -сайт.ru) ссылкой не считаем.
    const before = start > 0 ? text[start - 1] : "";
    const glued =
      /[@\-_./]/.test(before) ||
      (raw[0] === "@" && /[A-Za-zА-Яа-яЁё0-9]/.test(before)) ||
      (raw[0] === "@" && /^[.\w]/.test(text.slice(start + raw.length)) && !/^\.(\s|$)/.test(text.slice(start + raw.length)));
    const url = raw && !glued ? toUrl(raw, handles) : null;
    if (!url) continue;

    if (start > from) parts.push({ text: text.slice(from, start) });
    parts.push({ text: raw, url });
    from = start + raw.length;
    FIND.lastIndex = from;
  }
  if (from < text.length) parts.push({ text: text.slice(from) });
  return parts;
}
