import { AsyncLocalStorage } from "node:async_hooks";
import { vi } from "vitest";
import en from "@/i18n/messages/en.json";
import fr from "@/i18n/messages/fr.json";
import type { Locale } from "@/i18n/routing";

const messages = { en, fr };
const requestLocale = new AsyncLocalStorage<Locale>();

// Keep the locale specific to one server request, including async actions.
export function inLocale<T>(locale: Locale, run: () => T): T {
    return requestLocale.run(locale, run);
}

vi.mock("next-intl/server", async () => {
    const { createTranslator } = await import("next-intl");
    const current = () => requestLocale.getStore() ?? "fr";
    return {
        getLocale: async () => current(),
        getMessages: async () => messages[current()],
        getTranslations: async (namespace?: keyof typeof fr) => {
            const locale = current();
            return createTranslator({
                locale,
                messages: messages[locale],
                namespace,
            });
        },
    };
});
