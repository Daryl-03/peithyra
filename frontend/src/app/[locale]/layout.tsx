import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { ThemeProvider } from "next-themes";
import "../globals.css";
import { Toaster } from "@/components/ui/sonner";
import { routing } from "@/i18n/routing";

export default async function RootLayout({
    children,
    params,
}: Readonly<{
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
}>) {
    const { locale } = await params;
    if (!hasLocale(routing.locales, locale)) notFound();
    return (
        <html
            suppressHydrationWarning
            lang={locale}
            className="h-full antialiased"
        >
            <body className="min-h-screen flex flex-col flex-1 items-center w-full justify-center">
                <NextIntlClientProvider
                    locale={locale}
                    messages={await getMessages()}
                >
                    <ThemeProvider
                        attribute="class"
                        defaultTheme="system"
                        disableTransitionOnChange
                    >
                        {children}
                        <Toaster position="top-right" />
                    </ThemeProvider>
                </NextIntlClientProvider>
            </body>
        </html>
    );
}
