import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
    locales: ["en", "fr"],
    defaultLocale: "en",
    localePrefix: "always",
    localeCookie: { maxAge: 60 * 60 * 24 * 365 },
    // Page metadata declares alternates only for indexable routes.
    alternateLinks: false,
});

export type Locale = (typeof routing.locales)[number];
export const languageNames: Record<Locale, string> = {
    en: "English",
    fr: "Français",
};
