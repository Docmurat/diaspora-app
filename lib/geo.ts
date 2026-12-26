// Страны и города для подсказок в анкете (Веха 85, 26.12.2026).
// Лежат внутри приложения — подсказки появляются мгновенно, без сервера.
//
// Страна — только из списка («РФ», «Russia» → «Россия»). Город можно
// вписать свой; если его указали хотя бы двое участников, он тоже
// попадает в подсказки (база, city_suggestions).
//
// Формат страны: «Название|English|другие написания…». Первые — частые.

import { supabase } from "./supabase";

const COUNTRY_ROWS = `
Россия|Russia|РФ|Российская Федерация|Russian Federation|Росия|Рассия|RF
Турция|Turkey|Türkiye|Turkiye|Тюркие|Тюркия
Казахстан|Kazakhstan|РК
Киргизия|Kyrgyzstan|Кыргызстан|Киргизстан|Kirgizia
Узбекистан|Uzbekistan
Азербайджан|Azerbaijan
Грузия|Georgia
Германия|Germany|ФРГ|Deutschland
США|USA|Америка|Соединённые Штаты Америки|Соединённые Штаты|United States|US|America
Сирия|Syria
Иордания|Jordan
ОАЭ|UAE|Эмираты|Объединённые Арабские Эмираты|United Arab Emirates|Дубай
Саудовская Аравия|Saudi Arabia|КСА
Абхазия|Abkhazia
Австралия|Australia
Австрия|Austria
Албания|Albania
Алжир|Algeria
Ангола|Angola
Андорра|Andorra
Аргентина|Argentina
Армения|Armenia
Афганистан|Afghanistan
Багамы|Bahamas
Бангладеш|Bangladesh
Барбадос|Barbados
Бахрейн|Bahrain
Беларусь|Belarus|Белоруссия|РБ
Белиз|Belize
Бельгия|Belgium
Бенин|Benin
Болгария|Bulgaria
Боливия|Bolivia
Босния и Герцеговина|Bosnia and Herzegovina|Босния
Ботсвана|Botswana
Бразилия|Brazil
Бруней|Brunei
Буркина-Фасо|Burkina Faso
Бурунди|Burundi
Бутан|Bhutan
Ватикан|Vatican
Великобритания|United Kingdom|Англия|Британия|Шотландия|UK|England|Great Britain
Венгрия|Hungary
Венесуэла|Venezuela
Вьетнам|Vietnam
Габон|Gabon
Гаити|Haiti
Гайана|Guyana
Гамбия|Gambia
Гана|Ghana
Гватемала|Guatemala
Гвинея|Guinea
Гондурас|Honduras
Гонконг|Hong Kong
Греция|Greece
Дания|Denmark
Джибути|Djibouti
Доминиканская Республика|Dominican Republic|Доминикана
Египет|Egypt
Замбия|Zambia
Зимбабве|Zimbabwe
Израиль|Israel
Индия|India
Индонезия|Indonesia|Бали
Ирак|Iraq
Иран|Iran
Ирландия|Ireland
Исландия|Iceland
Испания|Spain
Италия|Italy|Italia
Йемен|Yemen
Камбоджа|Cambodia
Камерун|Cameroon
Канада|Canada
Катар|Qatar
Кения|Kenya
Кипр|Cyprus
Китай|China|КНР
Колумбия|Colombia
Конго|Congo
Коста-Рика|Costa Rica
Кот-д’Ивуар|Ivory Coast|Кот-д'Ивуар|Кот д Ивуар
Куба|Cuba
Кувейт|Kuwait
Лаос|Laos
Латвия|Latvia
Либерия|Liberia
Ливан|Lebanon
Ливия|Libya
Литва|Lithuania
Лихтенштейн|Liechtenstein
Люксембург|Luxembourg
Маврикий|Mauritius
Мавритания|Mauritania
Мадагаскар|Madagascar
Малави|Malawi
Малайзия|Malaysia
Мали|Mali
Мальдивы|Maldives
Мальта|Malta
Марокко|Morocco
Мексика|Mexico
Мозамбик|Mozambique
Молдова|Moldova|Молдавия
Монако|Monaco
Монголия|Mongolia
Мьянма|Myanmar|Бирма
Намибия|Namibia
Непал|Nepal
Нигер|Niger
Нигерия|Nigeria
Нидерланды|Netherlands|Голландия|Holland
Никарагуа|Nicaragua
Новая Зеландия|New Zealand
Норвегия|Norway
Оман|Oman
Пакистан|Pakistan
Палестина|Palestine
Панама|Panama
Парагвай|Paraguay
Перу|Peru
Польша|Poland
Португалия|Portugal
Руанда|Rwanda
Румыния|Romania
Сальвадор|El Salvador
Сан-Марино|San Marino
Северная Корея|North Korea|КНДР
Северная Македония|North Macedonia|Македония
Сейшелы|Seychelles
Сенегал|Senegal
Сербия|Serbia
Сингапур|Singapore
Словакия|Slovakia
Словения|Slovenia
Сомали|Somalia
Судан|Sudan
Сьерра-Леоне|Sierra Leone
Таджикистан|Tajikistan
Таиланд|Thailand|Тайланд
Тайвань|Taiwan
Танзания|Tanzania
Того|Togo
Тринидад и Тобаго|Trinidad and Tobago
Тунис|Tunisia
Туркменистан|Turkmenistan|Туркмения
Уганда|Uganda
Украина|Ukraine
Уругвай|Uruguay
Фиджи|Fiji
Филиппины|Philippines
Финляндия|Finland
Франция|France
Хорватия|Croatia
Чад|Chad
Черногория|Montenegro
Чехия|Czech Republic|Czechia
Чили|Chile
Швейцария|Switzerland
Швеция|Sweden
Шри-Ланка|Sri Lanka
Эквадор|Ecuador
Эритрея|Eritrea
Эстония|Estonia
Эфиопия|Ethiopia
ЮАР|South Africa|Южно-Африканская Республика|Южная Африка
Южная Корея|South Korea|Корея|Korea
Южная Осетия|South Ossetia
Южный Судан|South Sudan
Ямайка|Jamaica
Япония|Japan
`;

// Города: сперва Карачаево-Черкесия и Кабардино-Балкария с сёлами, потом
// крупные города. «=» — другие написания.
const CITY_ROWS: Record<string, string> = {
  Россия: `
Черкесск|Карачаевск|Усть-Джегута|Теберда|Домбай|Учкекен|Зеленчукская|Преградная|Кардоникская|Сторожевая|Архыз|Нижний Архыз|Маруха|Курджиново|Уруп|Медногорский|Хабез|Адыге-Хабль|Эркен-Шахар|Псыж|Кавказский|Чапаевское|Таллык|Дружба|Знаменка|Новый Карачай|Правокубанский|Орджоникидзевский|Мара-Аягъы=Мара-Аягы|Кумыш|Коста-Хетагурова|Каменномост|Хумара|Верхняя Теберда|Нижняя Теберда|Верхняя Мара|Нижняя Мара|Учкулан|Хурзук|Карт-Джурт|Хасаут|Хасаут-Греческое|Даусуз|Кызыл-Октябрь|Красногорская|Важное|Эльтаркач|Гюрюльдеук|Сары-Тюз|Новая Джегута|Джегута|Терезе|Первомайское|Римгорское|Джага|Кызыл-Покун|Красный Курган|Красный Восток|Элькуш|Кичи-Балык|
Нальчик|Тырныауз|Баксан|Прохладный|Терек|Чегем|Майский|Нарткала|Эльбрус|Терскол|Нейтрино|Верхний Баксан|Кёнделен|Лашкута|Бедык|Былым|Яникой|Хасанья|Белая Речка|Кашхатау|Бабугент|Безенги|Верхняя Балкария|Герпегеж|Верхняя Жемтала|Жемтала|Зарагиж|Карасу|Ташлы-Тала|Хушто-Сырт|Нижний Чегем|Верхний Чегем|Булунгу|Эльтюбю|Аушигер|Лечинкай|Шалушка|Залукокоаже|Каменка|Кичмалка|Хабаз|Белокаменское|
Москва=Мск=Moscow=Масква|Санкт-Петербург=СПб=Питер=Петербург=Saint Petersburg|Ставрополь|Пятигорск|Кисловодск|Ессентуки|Минеральные Воды=Минводы|Железноводск|Лермонтов|Георгиевск|Невинномысск|Михайловск|Будённовск|Светлоград|Изобильный|Краснодар|Сочи|Адлер|Анапа|Новороссийск|Геленджик|Туапсе|Армавир|Майкоп|Ростов-на-Дону=Ростов|Таганрог|Шахты|Волгодонск|Новочеркасск|Батайск|Владикавказ|Беслан|Грозный|Гудермес|Аргун|Магас|Назрань|Махачкала|Дербент|Каспийск|Хасавюрт|Кизляр|Элиста|Астрахань|Волгоград|Волжский|Саратов|Энгельс|Самара|Тольятти|Сызрань|Пенза|Ульяновск|Казань|Набережные Челны|Нижнекамск|Альметьевск|Иннополис|Уфа|Стерлитамак|Оренбург|Орск|Ижевск|Пермь|Березники|Киров|Йошкар-Ола|Чебоксары|Саранск|Нижний Новгород|Дзержинск|Владимир|Ковров|Муром|Иваново|Кострома|Ярославль|Рыбинск|Вологда|Череповец|Тверь|Великий Новгород|Псков|Калининград|Мурманск|Петрозаводск|Архангельск|Северодвинск|Сыктывкар|Ухта|Нарьян-Мар|Смоленск|Брянск|Калуга|Обнинск|Тула|Новомосковск|Рязань|Липецк|Елец|Тамбов|Мичуринск|Воронеж|Белгород|Старый Оскол|Курск|Орёл|
Балашиха|Подольск|Химки|Мытищи|Королёв|Люберцы|Красногорск|Одинцово|Домодедово|Щёлково|Серпухов|Коломна|Электросталь|Раменское|Долгопрудный|Реутов|Лобня|Пушкино|Жуковский|Видное|Ногинск|Клин|Дмитров|Сергиев Посад|Дубна|Зеленоград|Троицк|Ивантеевка|Фрязино|Котельники|Дзержинский|Лыткарино|Истра|Солнечногорск|Наро-Фоминск|Чехов|Ступино|Всеволожск|Гатчина|Выборг|Мурино|Колпино|Пушкин|Кронштадт|
Екатеринбург=Екб|Нижний Тагил|Каменск-Уральский|Челябинск|Магнитогорск|Златоуст|Миасс|Курган|Тюмень|Тобольск|Сургут|Нижневартовск|Нефтеюганск|Ханты-Мансийск|Салехард|Новый Уренгой|Ноябрьск|Надым|Омск|Томск|Новосибирск=Новосиб|Бердск|Барнаул|Бийск|Горно-Алтайск|Кемерово|Новокузнецк|Красноярск|Норильск|Абакан|Кызыл|Иркутск|Ангарск|Братск|Улан-Удэ|Чита|Якутск|Благовещенск|Хабаровск|Комсомольск-на-Амуре|Биробиджан|Владивосток|Уссурийск|Находка|Южно-Сахалинск|Магадан|Петропавловск-Камчатский|Анадырь|Симферополь|Севастополь|Ялта|Керчь|Евпатория|Феодосия`,
  Турция: `Стамбул=Istanbul=İstanbul|Анкара=Ankara|Эскишехир=Eskişehir=Eskisehir|Конья=Konya|Анталья=Antalya=Анталия|Измир=Izmir=İzmir|Бурса=Bursa|Афьонкарахисар=Afyonkarahisar=Afyon|Кайсери=Kayseri|Токат=Tokat|Сивас=Sivas|Адана=Adana|Мерсин=Mersin|Аланья=Alanya|Бодрум=Bodrum|Газиантеп=Gaziantep|Самсун=Samsun|Трабзон=Trabzon|Ялова=Yalova|Коджаэли=Kocaeli=Измит|Сакарья=Sakarya|Денизли=Denizli|Мугла=Muğla|Аксарай=Aksaray|Кахраманмараш=Kahramanmaraş`,
  Казахстан: `Алматы=Алма-Ата=Almaty|Астана=Astana=Нур-Султан|Шымкент=Чимкент|Караганда|Тараз|Актобе|Атырау|Актау|Павлодар|Усть-Каменогорск|Семей|Костанай|Кокшетау|Петропавловск|Талдыкорган|Туркестан|Уральск|Кызылорда`,
  Киргизия: `Бишкек=Bishkek=Фрунзе|Ош|Джалал-Абад|Каракол|Токмок|Талас|Нарын|Кара-Балта|Чолпон-Ата`,
  Узбекистан: `Ташкент|Самарканд|Бухара|Наманган|Андижан|Фергана|Нукус|Хива`,
  Азербайджан: `Баку=Baku|Гянджа|Сумгаит|Ленкорань|Губа`,
  Грузия: `Тбилиси=Tbilisi|Батуми=Batumi|Кутаиси|Рустави`,
  Германия: `Берлин=Berlin|Мюнхен=Munich=München|Гамбург=Hamburg|Кёльн=Cologne=Köln|Франкфурт-на-Майне=Frankfurt=Франкфурт|Штутгарт=Stuttgart|Дюссельдорф=Düsseldorf|Лейпциг|Дрезден|Ганновер|Нюрнберг|Бремен|Дортмунд|Эссен`,
  США: `Нью-Йорк=New York|Патерсон=Paterson|Лос-Анджелес=Los Angeles|Чикаго=Chicago|Майами=Miami|Хьюстон=Houston|Сан-Франциско=San Francisco|Вашингтон=Washington|Бостон=Boston|Филадельфия=Philadelphia|Сиэтл=Seattle|Даллас=Dallas|Атланта=Atlanta|Сан-Диего=San Diego|Денвер=Denver|Лас-Вегас=Las Vegas`,
  Сирия: `Дамаск=Damascus|Алеппо|Хомс|Латакия`,
  Иордания: `Амман=Amman|Зарка|Ирбид|Акаба`,
  ОАЭ: `Дубай=Dubai|Абу-Даби=Abu Dhabi|Шарджа=Sharjah|Аджман`,
  "Саудовская Аравия": `Мекка=Makkah=Mecca|Медина=Madinah=Medina|Джидда=Jeddah|Эр-Рияд=Riyadh`,
  Абхазия: `Сухум=Сухуми|Гагра|Пицунда|Гудаута|Новый Афон`,
  "Южная Осетия": `Цхинвал=Цхинвали`,
  Армения: `Ереван=Yerevan|Гюмри|Ванадзор`,
  Беларусь: `Минск=Minsk|Гомель|Брест|Гродно|Витебск|Могилёв`,
  Украина: `Киев=Kyiv|Харьков|Одесса|Днепр|Львов|Запорожье`,
  Таджикистан: `Душанбе|Худжанд`,
  Туркменистан: `Ашхабад`,
  Монголия: `Улан-Батор`,
  Италия: `Рим=Rome=Roma|Милан=Milan=Milano|Турин=Torino|Болонья=Bologna|Флоренция=Florence=Firenze|Неаполь=Naples=Napoli|Венеция=Venice|Верона|Генуя|Палермо|Бари|Падуя`,
  Франция: `Париж=Paris|Ницца=Nice|Лион=Lyon|Марсель=Marseille|Страсбург|Тулуза`,
  Испания: `Мадрид=Madrid|Барселона=Barcelona|Валенсия|Малага|Аликанте`,
  Великобритания: `Лондон=London|Манчестер=Manchester|Бирмингем|Эдинбург`,
  Нидерланды: `Амстердам=Amsterdam|Роттердам|Гаага|Утрехт`,
  Бельгия: `Брюссель=Brussels|Антверпен|Гент`,
  Австрия: `Вена=Vienna=Wien|Зальцбург|Грац|Инсбрук`,
  Швейцария: `Цюрих=Zurich|Женева=Geneva|Базель|Берн`,
  Чехия: `Прага=Prague|Брно|Карловы Вары`,
  Польша: `Варшава=Warsaw|Краков|Вроцлав|Гданьск`,
  Португалия: `Лиссабон=Lisbon|Порту`,
  Греция: `Афины=Athens|Салоники`,
  Кипр: `Лимассол=Limassol|Никосия|Ларнака|Пафос`,
  Сербия: `Белград=Belgrade|Нови-Сад`,
  Болгария: `София=Sofia|Варна|Бургас|Пловдив`,
  Швеция: `Стокгольм=Stockholm|Гётеборг|Мальмё`,
  Норвегия: `Осло=Oslo|Берген`,
  Финляндия: `Хельсинки=Helsinki|Эспоо|Тампере`,
  Дания: `Копенгаген=Copenhagen`,
  Венгрия: `Будапешт=Budapest`,
  Канада: `Торонто=Toronto|Монреаль=Montreal|Ванкувер=Vancouver|Оттава|Калгари`,
  Египет: `Каир=Cairo|Александрия|Хургада|Шарм-эш-Шейх`,
  Катар: `Доха=Doha`,
  Израиль: `Тель-Авив=Tel Aviv|Иерусалим=Jerusalem|Хайфа`,
  Китай: `Пекин=Beijing|Шанхай=Shanghai|Гуанчжоу|Шэньчжэнь`,
  "Южная Корея": `Сеул=Seoul|Пусан`,
  Япония: `Токио=Tokyo|Осака=Osaka`,
  Таиланд: `Бангкок=Bangkok|Пхукет|Паттайя`,
  Индонезия: `Джакарта|Денпасар`,
  Малайзия: `Куала-Лумпур=Kuala Lumpur`,
  Австралия: `Сидней=Sydney|Мельбурн=Melbourne`,
};

// Для сравнения: маленькие буквы, ё = е, без точек, тире, кавычек и
// без «г.», «село», «станица» впереди.
export const geoKey = (value: string): string =>
  value
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/i̇/g, "i")
    .replace(/[.'’"«»]/g, "")
    .replace(/[\s\-–—]+/g, " ")
    .trim()
    .replace(/^(г|гор|город|село|аул|пос|поселок|пгт|станица|ст) (?=.)/, "");

type Place = { name: string; keys: string[]; country?: string };

const COUNTRIES: Place[] = COUNTRY_ROWS.trim()
  .split("\n")
  .map((row) => {
    const names = row.split("|");
    return { name: names[0], keys: names.map(geoKey) };
  });

const CITIES: Place[] = Object.entries(CITY_ROWS).flatMap(([country, rows]) =>
  rows
    .split("|")
    .map((row) => row.trim())
    .filter(Boolean)
    .map((row) => {
      const names = row.split("=");
      return { name: names[0], keys: names.map(geoKey), country };
    }),
);

const exact = (list: Place[], value: string): Place | undefined => {
  const key = geoKey(value);
  return key ? list.find((place) => place.keys.includes(key)) : undefined;
};

// «РФ» → «Россия»; не из списка — null.
export const canonicalCountry = (value: string): string | null =>
  exact(COUNTRIES, value)?.name ?? null;

// Известный город — правильное написание; свой — как написан.
export function canonicalCity(value: string, country?: string): string {
  const clean = value.trim().replace(/\s+/g, " ");
  const mine = country
    ? CITIES.filter((place) => place.country === country)
    : CITIES;
  return exact(mine, clean)?.name ?? clean;
}

// Для подсказок «къ» = «к», «гъ» = «г»: «Каш» предложит «Къашхатау».
// Само написание при этом не меняем.
const fold = (key: string) => key.replace(/къ/g, "к").replace(/гъ/g, "г");

function suggest(list: Place[], value: string, max: number): Place[] {
  const key = fold(geoKey(value));
  if (!key) return [];
  const starts = list.filter((place) =>
    place.keys.some((k) => fold(k).startsWith(key)),
  );
  // Второе слово названия: «Вод» → «Минеральные Воды».
  const inside = list.filter(
    (place) =>
      !starts.includes(place) && place.keys.some((k) => fold(k).includes(" " + key)),
  );
  return [...starts, ...inside].slice(0, max);
}

export const suggestCountries = (value: string): string[] =>
  suggest(COUNTRIES, value, 5).map((place) => place.name);

export function suggestCities(value: string, country?: string): string[] {
  const all = [...CITIES, ...communityCities];
  const list = country
    ? all.filter((place) => !place.country || place.country === country)
    : all;
  return [
    ...new Set(suggest(list, value, 8).map((place) => place.name)),
  ].slice(0, 5);
}

// ── Города, которые добавили сами участники (указали хотя бы двое). ──
// Спрашиваем базу один раз за запуск; не вышло — хватит списка выше.
let communityCities: Place[] = [];
let asked = false;

export async function loadCommunityCities(): Promise<void> {
  if (asked) return;
  asked = true;
  try {
    const { data, error } = await supabase.rpc("city_suggestions");
    if (error || !Array.isArray(data)) {
      asked = false;
      return;
    }
    communityCities = data
      .filter((row: any) => row?.city && !exact(CITIES, row.city))
      .map((row: any) => ({
        name: row.city as string,
        keys: [geoKey(row.city)],
        country: canonicalCountry(row.country || "") ?? undefined,
      }));
  } catch {
    asked = false;
  }
}
