import { vi } from "vitest";

// Run real ICU messages without a Next.js request context in unit tests.
vi.mock("next-intl/server", async () => {
    const { createTranslator } = await import("next-intl");
    const { default: messages } = await import("@/i18n/messages/fr.json");
    return {
        getLocale: async () => "fr",
        getMessages: async () => messages,
        getTranslations: async (namespace?: keyof typeof messages) =>
            createTranslator({ locale: "fr", messages, namespace }),
    };
});
