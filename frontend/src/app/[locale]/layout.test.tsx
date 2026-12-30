import {
    act,
    cleanup,
    fireEvent,
    render,
    screen,
} from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Header } from "@/components/layout/header";
import RootLayout from "./layout";

vi.mock("next/navigation", async (importOriginal) => ({
    ...(await importOriginal<typeof import("next/navigation")>()),
    usePathname: () => "/fr",
    useRouter: () => ({}),
}));

function mockSystemTheme(initial: "light" | "dark") {
    const media = new EventTarget();
    const query = Object.assign(media, {
        matches: initial === "dark",
        addListener: media.addEventListener.bind(media, "change"),
        removeListener: media.removeEventListener.bind(media, "change"),
    });
    vi.stubGlobal("matchMedia", () => query);
    return (theme: "light" | "dark") => {
        act(() => {
            query.matches = theme === "dark";
            query.dispatchEvent(
                Object.assign(new Event("change"), { matches: query.matches }),
            );
        });
    };
}

async function mountPage(authenticated = false) {
    render(
        await RootLayout({
            params: Promise.resolve({ locale: "fr" }),
            children: (
                <Header
                    authenticated={authenticated}
                    username={authenticated ? "Camille" : undefined}
                />
            ),
        }),
        { container: document },
    );
}

function unmountPage() {
    cleanup();
    document.documentElement.classList.remove("dark", "light");
    document.documentElement.style.removeProperty("color-scheme");
}

afterEach(() => {
    unmountPage();
    vi.unstubAllGlobals();
    localStorage.removeItem("theme");
});

function toggleTheme() {
    fireEvent.click(screen.getByRole("button", { name: /Passer au mode/ }));
}

function expectTheme(theme: "dark" | "light") {
    const classes = document.documentElement.classList;
    expect(classes.contains(theme)).toBe(true);
    expect(classes.contains(theme === "dark" ? "light" : "dark")).toBe(false);
}

test.each([
    { authenticated: false, system: "dark", expected: "light" },
    { authenticated: true, system: "light", expected: "dark" },
] as const)("le bouton change le thème dans les deux sens (membre : $authenticated)", async ({
    authenticated,
    system,
    expected,
}) => {
    mockSystemTheme(system);
    await mountPage(authenticated);
    expectTheme(system);
    expect(screen.queryByRole("combobox")).toBeNull();
    toggleTheme();
    expectTheme(expected);
    expect(localStorage.getItem("theme")).toBe(expected);
    toggleTheme();
    expectTheme(system);
    expect(localStorage.getItem("theme")).toBe(system);
});

test("le thème choisi est rétabli au rechargement même si le système reste clair", async () => {
    mockSystemTheme("light");
    await mountPage();
    expectTheme("light");
    toggleTheme();
    expectTheme("dark");
    unmountPage();
    await mountPage();
    expectTheme("dark");
});

test("sans choix manuel, le thème suit le système sans enregistrer de préférence", async () => {
    const changeSystemTheme = mockSystemTheme("light");
    await mountPage();
    changeSystemTheme("dark");
    expectTheme("dark");
    changeSystemTheme("light");
    expectTheme("light");
    expect(localStorage.getItem("theme")).toBeNull();
});

test("les changements du système ne remplacent pas le choix manuel", async () => {
    const changeSystemTheme = mockSystemTheme("dark");
    await mountPage();
    toggleTheme();
    expectTheme("light");
    changeSystemTheme("light");
    changeSystemTheme("dark");
    expectTheme("light");
    expect(localStorage.getItem("theme")).toBe("light");
});
