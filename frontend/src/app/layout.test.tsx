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

function mountPage(authenticated = false) {
    render(
        <RootLayout>
            <Header
                authenticated={authenticated}
                username={authenticated ? "Camille" : undefined}
            />
        </RootLayout>,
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
] as const)("le bouton change le thème dans les deux sens (membre : $authenticated)", ({
    authenticated,
    system,
    expected,
}) => {
    mockSystemTheme(system);
    mountPage(authenticated);
    expectTheme(system);
    expect(screen.queryByRole("combobox")).toBeNull();
    toggleTheme();
    expectTheme(expected);
    expect(localStorage.getItem("theme")).toBe(expected);
    toggleTheme();
    expectTheme(system);
    expect(localStorage.getItem("theme")).toBe(system);
});

test("le thème choisi est rétabli au rechargement même si le système reste clair", () => {
    mockSystemTheme("light");
    mountPage();
    expectTheme("light");
    toggleTheme();
    expectTheme("dark");
    unmountPage();
    mountPage();
    expectTheme("dark");
});

test("sans choix manuel, le thème suit le système sans enregistrer de préférence", () => {
    const changeSystemTheme = mockSystemTheme("light");
    mountPage();
    changeSystemTheme("dark");
    expectTheme("dark");
    changeSystemTheme("light");
    expectTheme("light");
    expect(localStorage.getItem("theme")).toBeNull();
});

test("les changements du système ne remplacent pas le choix manuel", () => {
    const changeSystemTheme = mockSystemTheme("dark");
    mountPage();
    toggleTheme();
    expectTheme("light");
    changeSystemTheme("light");
    changeSystemTheme("dark");
    expectTheme("light");
    expect(localStorage.getItem("theme")).toBe("light");
});
