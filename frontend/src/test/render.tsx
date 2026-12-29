import { render as renderReact } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import en from "@/i18n/messages/en.json";
import fr from "@/i18n/messages/fr.json";
import type { Locale } from "@/i18n/routing";

const messages = { en, fr };
export function render(ui: ReactNode, locale: Locale = "fr") {
    return renderReact(ui, {
        wrapper: ({ children }) => (
            <NextIntlClientProvider
                locale={locale}
                messages={messages[locale]}
                timeZone="UTC"
            >
                {children}
            </NextIntlClientProvider>
        ),
    });
}
