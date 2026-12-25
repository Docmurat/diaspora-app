// Ссылки ресурса (Веха 82): сайт, Телеграм и магазины приложений.
// Что за ссылка — узнаём по адресу; какие показывать — по телефону:
// на Android — Google Play и RuStore, на iPhone — App Store, на
// компьютере — все.

import { Platform } from "react-native";

export type LinkKind =
  | "play"
  | "rustore"
  | "ios"
  | "telegram"
  | "instagram"
  | "vk"
  | "youtube"
  | "site";

export type ResourceLink = { kind: LinkKind; url: string };

type WithLinks = {
  url: string;
  url_android?: string | null;
  url_rustore?: string | null;
  url_ios?: string | null;
};

export function hostOf(url: string): string {
  return url
    .replace(/^https?:\/\//i, "")
    .split(/[/?#:]/)[0]
    .replace(/^(www|m)\./i, "")
    .toLowerCase();
}

export function linkKind(url: string): LinkKind {
  const host = hostOf(url);
  const is = (...names: string[]) =>
    names.some((name) => host === name || host.endsWith(`.${name}`));

  if (is("play.google.com")) return "play";
  if (is("rustore.ru")) return "rustore";
  if (is("apps.apple.com", "itunes.apple.com")) return "ios";
  if (is("t.me", "telegram.me")) return "telegram";
  if (is("instagram.com")) return "instagram";
  if (is("vk.com", "vk.ru", "vk.me")) return "vk";
  if (is("youtube.com", "youtu.be")) return "youtube";
  return "site";
}

export function allLinks(item: WithLinks): ResourceLink[] {
  const urls = [item.url, item.url_android, item.url_rustore, item.url_ios];
  const unique = Array.from(new Set(urls.filter(Boolean) as string[]));
  return unique.map((url) => ({ kind: linkKind(url), url }));
}

type Device = "android" | "ios" | "desktop";

// На iPhone приложения пока нет — там открывают сайт: смотрим, с чего он
// открыт.
function currentDevice(): Device {
  if (Platform.OS === "ios") return "ios";
  if (Platform.OS === "android") return "android";
  const agent = typeof navigator !== "undefined" ? navigator.userAgent : "";
  if (/iPhone|iPad|iPod/i.test(agent)) return "ios";
  if (/Android/i.test(agent)) return "android";
  return "desktop";
}

// Ссылки для этого телефона. Если подходящих нет (приложение только для
// другого телефона) — отдаём что есть и говорим об этом (onlyFor).
export function linksForDevice(
  item: WithLinks,
  device: Device = currentDevice(),
): { links: ResourceLink[]; onlyFor: "android" | "ios" | null } {
  const links = allLinks(item);
  if (device === "desktop") return { links, onlyFor: null };

  const foreign: LinkKind[] =
    device === "android" ? ["ios"] : ["play", "rustore"];
  const fitting = links.filter((link) => !foreign.includes(link.kind));

  return fitting.length > 0
    ? { links: fitting, onlyFor: null }
    : { links, onlyFor: device === "android" ? "ios" : "android" };
}
