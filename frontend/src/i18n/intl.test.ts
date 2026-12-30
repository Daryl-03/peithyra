import { createTranslator } from "next-intl";
import { afterEach, describe, expect, test, vi } from "vitest";
import { getContactSchema } from "@/features/contact/model/contact";
import { responseTimeLabel } from "@/features/debates/model/response-time";
import { getOnboardingFormSchema } from "@/features/onboarding/model/onboarding-schema";
import { inLocale } from "@/test/intl";
import en from "./messages/en.json";
import fr from "./messages/fr.json";
import { pageMetadata } from "./metadata";

afterEach(() => vi.unstubAllEnvs());

function keys(messages: Record<string, unknown>): string[] {
    return Object.entries(messages)
        .flatMap(([key, message]) => {
            if (message && typeof message === "object")
                return keys(message as Record<string, unknown>).map(
                    (child) => `${key}.${child}`,
                );
            expect(typeof message).toBe("string");
            expect(message).not.toBe("");
            return [key];
        })
        .sort();
}

test("both languages include the entire catalog", () => {
    expect(keys(en)).toEqual(keys(fr));
});

test.each([
    ["fr", fr, "1 minute", "2 minutes et 1 seconde", "2 tours"],
    ["en", en, "1 minute", "2 minutes and 1 second", "2 rounds"],
] as const)("formats time and rounds in %s", (locale, messages, minute, extended, rounds) => {
    const t = createTranslator({ locale, messages });
    expect(responseTimeLabel(60, t)).toBe(minute);
    expect(responseTimeLabel(121, t)).toBe(extended);
    expect(t("debate.roundCount", { count: 2 })).toBe(rounds);
});

test("contact and profile validation use the chosen language", () => {
    const t = createTranslator({ locale: "en", messages: en });
    const result = getContactSchema(t).safeParse({
        reason: "bug",
        email: "no",
        message: "  ",
        website: "",
    });
    expect(result.error?.issues.map((i) => i.message)).toEqual([
        "Enter a valid email address.",
        "Write a message before sending it.",
    ]);
    expect(
        getOnboardingFormSchema(t).safeParse({ username: "abcd" }).error
            ?.issues[0]?.message,
    ).toBe("Your username must be at least 5 characters long.");
});

describe.each(["en", "fr"] as const)("metadata in %s", (locale) => {
    const messages = { en, fr }[locale].metadata;
    test.each([
        ["home", ""],
        ["agora", "/agora"],
        ["contact", "/contact"],
    ] as const)("provides a self-canonical URL and reciprocal links for %s", async (page, path) => {
        const origin = "https://peithyra.example";
        vi.stubEnv("KINDE_SITE_URL", origin);
        const metadata = await inLocale(locale, () => pageMetadata(page));
        expect(metadata.title).toBe(messages[page]);
        expect(metadata.description).toBe(messages[`${page}Description`]);
        expect(metadata.alternates?.canonical?.toString()).toBe(
            `${origin}/${locale}${path}`,
        );
        expect(metadata.alternates?.languages).toEqual({
            fr: new URL(`/fr${path}`, origin),
            en: new URL(`/en${path}`, origin),
            "x-default": new URL(path || "/", origin),
        });
    });
});
