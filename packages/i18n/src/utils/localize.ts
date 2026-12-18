import type { Path } from "history";
import { createPath, parsePath } from "history";
import type { IntlShape, MessageDescriptor } from "react-intl";

import { commonMessages } from "../messages";
import type { Locales } from "../types";

export function isLocale(locale?: string): locale is Locales {
  return locale === "en" || locale === "fr";
}

export function getLocale(intl: IntlShape): Locales {
  const { locale } = intl;
  if (isLocale(locale)) {
    return locale;
  }
  return "en";
}

export function oppositeLocale(locale: Locales): Locales {
  return locale === "fr" ? "en" : "fr";
}

export const changeLocale = (locale: Locales) => {
  localStorage.setItem("stored_locale", locale);
};

export function localizePath(
  path: string | Partial<Path>,
  locale: string,
): string {
  const inputPath = typeof path === "string" ? parsePath(path) : path;

  const pathIsAbsolute = inputPath.pathname?.startsWith("/");
  const pathSegments = inputPath.pathname?.split("/") ?? [];

  // Check if path is already localized, ie starts with a valid locale.
  const currentLocale = pathSegments[pathIsAbsolute ? 1 : 0];
  const isLocalized = isLocale(currentLocale);

  const outputSegments = [...pathSegments];
  if (isLocalized) {
    // If path is already localized, swap out the locale segment.
    outputSegments[pathIsAbsolute ? 1 : 0] = locale;
  } else {
    // Otherwise, add the locale segment to the beginning of the path.
    outputSegments.splice(pathIsAbsolute ? 1 : 0, 0, locale);
  }
  return createPath({
    pathname: outputSegments.join("/"),
    search: inputPath.search,
    hash: inputPath.hash,
  });
}

export function localeRedirect(locale: Locales) {
  window.location.replace(localizePath(window.location, locale));
}

type LocalizedStringOptions =
  | { intl: IntlShape; fallback?: string | MessageDescriptor }
  | { intl?: never; fallback: string };

type Localized = { localized?: string | null; en?: never; fr?: never };

export const localizedString = (
  localized: string | Localized | null | undefined,
  { intl, fallback }: LocalizedStringOptions,
): string => {
  const value =
    typeof localized === "string" ? localized : localized?.localized;

  if (value) {
    return value;
  }

  if (typeof fallback === "string") {
    return fallback;
  }

  return intl?.formatMessage(fallback ?? commonMessages.notAvailable) ?? "";
};

export const localizeCurrency = (
  value: number,
  locale: string,
  currency = "CAD",
) => {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(value);
};

export const localizeSalaryRange = (
  min: number | null | undefined,
  max: number | null | undefined,
  locale: string,
  currency = "USD",
) => {
  let salaryRange;
  if (min || max) {
    if (min && max) {
      salaryRange = `${localizeCurrency(
        min,
        locale,
        currency,
      )} - ${localizeCurrency(max, locale, currency)}`;
    } else if (min) {
      salaryRange = localizeCurrency(min, locale, currency);
    } else if (max) {
      salaryRange = localizeCurrency(max, locale, currency);
    }
  }

  return salaryRange;
};
