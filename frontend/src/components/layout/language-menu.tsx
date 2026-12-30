"use client";

import { Popover } from "@base-ui/react/popover";
import { Check, Globe } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { beginLanguageChange } from "@/i18n/language-draft";
import { usePathname, useRouter } from "@/i18n/navigation";
import { languageNames, routing } from "@/i18n/routing";

export function LanguageMenu() {
    const locale = useLocale();
    const t = useTranslations("nav");
    const path = usePathname();
    const router = useRouter();
    const label = t("language", { language: languageNames[locale] });
    return (
        <Popover.Root>
            <Popover.Trigger
                aria-label={label}
                title={label}
                className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring"
            >
                <Globe size={20} aria-hidden />
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Positioner
                    align="end"
                    sideOffset={6}
                    className="z-[70]"
                >
                    <Popover.Popup
                        aria-label={label}
                        className="min-w-40 rounded-xl border bg-card p-1 text-[15px] font-medium text-foreground shadow-sm"
                    >
                        {routing.locales.map((lang) => (
                            <Popover.Close
                                key={lang}
                                lang={lang}
                                aria-current={
                                    lang === locale ? "true" : undefined
                                }
                                className="flex min-h-11 w-full items-center justify-between gap-4 rounded-lg px-3 hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring"
                                onClick={() => {
                                    if (lang === locale) return;
                                    const { search, hash } = window.location;
                                    beginLanguageChange(lang);
                                    router.replace(path + search + hash, {
                                        locale: lang,
                                        scroll: false,
                                    });
                                }}
                            >
                                {languageNames[lang]}
                                {lang === locale && (
                                    <Check size={16} aria-hidden />
                                )}
                            </Popover.Close>
                        ))}
                    </Popover.Popup>
                </Popover.Positioner>
            </Popover.Portal>
        </Popover.Root>
    );
}
