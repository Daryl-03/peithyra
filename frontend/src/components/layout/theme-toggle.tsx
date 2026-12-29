"use client";

import { Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";

export function ThemeToggle() {
    const t = useTranslations();

    const { resolvedTheme, setTheme } = useTheme();
    return (
        <button
            type="button"
            className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring"
            onClick={() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
        >
            <span className="dark:hidden">
                <Moon size={20} aria-hidden="true" />
                <span className="sr-only">{t("nav.dark")}</span>
            </span>
            <span className="hidden dark:block">
                <Sun size={20} aria-hidden="true" />
                <span className="sr-only">{t("nav.light")}</span>
            </span>
        </button>
    );
}
