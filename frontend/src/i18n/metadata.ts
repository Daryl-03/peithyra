import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { routing } from "./routing";

const publicPages = {
    home: "",
    agora: "/agora",
    contact: "/contact",
} as const;

export async function pageMetadata(
    page:
        | keyof typeof publicPages
        | "newDebate"
        | "live"
        | "onboarding"
        | "proposal"
        | "authError",
): Promise<Metadata> {
    const locale = await getLocale();
    const t = await getTranslations("metadata");
    const title = t(page);
    if (page === "proposal") return { title };
    if (!(page in publicPages)) return { title, robots: { index: false } };
    const name = page as keyof typeof publicPages;
    const path = publicPages[name];
    const site = process.env.KINDE_SITE_URL;
    if (!site) return { title, description: t(`${name}Description`) };
    const base = new URL(site);
    const url = (lang: string) => new URL(`/${lang}${path}`, base);
    return {
        title,
        description: t(`${name}Description`),
        alternates: {
            canonical: url(locale),
            languages: {
                ...Object.fromEntries(
                    routing.locales.map((lang) => [lang, url(lang)]),
                ),
                "x-default": new URL(path || "/", base),
            },
        },
    };
}
