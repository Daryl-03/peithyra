import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
    title: "Peithyra",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="fr" className="h-full antialiased">
            <body className="min-h-screen flex flex-col flex-1 items-center w-full justify-center">
                {children}
                <Toaster position="top-right" />
            </body>
        </html>
    );
}
