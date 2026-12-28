"use client";

import { useTheme } from "next-themes";

export function AppearanceSelect() {
    const { theme, setTheme } = useTheme();
    return (
        <label className="flex min-h-11 items-center justify-between gap-5 text-[15px] font-medium">
            Apparence
            <select
                className="min-h-11 cursor-pointer rounded-md bg-transparent text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                value={theme ?? "system"}
                onChange={(event) => setTheme(event.currentTarget.value)}
            >
                <option value="system">Système</option>
                <option value="light">Clair</option>
                <option value="dark">Sombre</option>
            </select>
        </label>
    );
}
