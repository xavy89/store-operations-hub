/* Modified for the generic Store Operations Hub public edition on 2026-12-05.
 * SPDX-License-Identifier: GPL-2.0-or-later */
type HubConfiguration = {
  api: string;
  nonce: string;
  user: string;
  initials: string;
  login: string;
  brandName: string;
  timezone: string;
  currency: string;
  demo?: boolean;
};
export const config: HubConfiguration = (
  window as unknown as { StoreOps: HubConfiguration }
).StoreOps;
/** Format dates using the site's IANA zone or WordPress fixed UTC offset. */
export function formatInTimezone(
  value: Date | string,
  options: Intl.DateTimeFormatOptions,
  timezone = config.timezone || "UTC",
  locale = "en-US",
) {
  return formatterFor(value, options, timezone, locale).format();
}
function formatterFor(
  value: Date | string,
  options: Intl.DateTimeFormatOptions,
  timezone: string,
  locale: string,
) {
  let date = typeof value === "string" ? new Date(value) : new Date(value.getTime());
  let zone = timezone || "UTC";
  const offset = /^([+-])(\d{2}):(\d{2})$/.exec(zone);
  if (offset) {
    const minutes = (Number(offset[2]) * 60 + Number(offset[3])) *
      (offset[1] === "-" ? -1 : 1);
    date = new Date(date.getTime() + minutes * 60000);
    zone = "UTC";
  }
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat(locale, { ...options, timeZone: zone });
  } catch {
    formatter = new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });
  }
  return {
    format: () => Number.isNaN(date.getTime()) ? "Unknown date" : formatter.format(date),
    parts: () => formatter.formatToParts(date),
  };
}
export function dateInStore(value: Date | string = new Date()) {
  const parts = formatterFor(value, {
    year: "numeric", month: "2-digit", day: "2-digit",
  }, config.timezone || "UTC", "en-US").parts();
  const part = (name: string) => parts.find((p) => p.type === name)?.value || "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function wpFetch(path: string, options: RequestInit = {}) {
  const base = new URL(config.api, window.location.href);
  const question = path.indexOf("?");
  const route = question < 0 ? path : path.slice(0, question);
  if (base.searchParams.has("rest_route")) {
    const prefix = base.searchParams.get("rest_route")!.replace(/\/$/, "");
    base.searchParams.set("rest_route", prefix + "/" + route);
  } else {
    base.pathname = base.pathname.replace(/\/$/, "") + "/" + route;
  }
  if (question >= 0)
    new URLSearchParams(path.slice(question + 1)).forEach((value, key) =>
      base.searchParams.set(key, value),
    );
  const headers = new Headers(options.headers);
  headers.set("X-WP-Nonce", config.nonce);
  return fetch(base.toString(), {
    ...options,
    credentials: "same-origin",
    cache: "no-store",
    headers,
  });
}
