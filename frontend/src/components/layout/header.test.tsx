import { cleanup, fireEvent, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, expect, test, vi } from "vitest";
import {
    CreateDebateButton,
    NewDebateLink,
} from "@/features/debates/components/creation/create-debate-button";
import {
    clearCreationIntent,
    consumeCreationIntent,
    saveCreationIntent,
} from "@/features/debates/components/creation/debate-creation-intent";
import { render } from "@/test/render";
import { Header } from "./header";

const replace = vi.hoisted(() => vi.fn());
const pathname = vi.hoisted(() => vi.fn(() => "/fr/agora"));
vi.mock("next/navigation", async (importOriginal) => ({
    ...(await importOriginal<typeof import("next/navigation")>()),
    usePathname: pathname,
    useRouter: () => ({ replace }),
}));

afterEach(() => {
    cleanup();
    pathname.mockReset();
    replace.mockClear();
    vi.restoreAllMocks();
    clearCreationIntent();
});

function CreationHeader({ authenticated }: { authenticated: boolean }) {
    return (
        <Header authenticated={authenticated}>
            <CreateDebateButton authenticated={authenticated} />
        </Header>
    );
}

test("un membre dispose d’un lien vers la page de création", () => {
    render(<CreationHeader authenticated />);
    expect(
        screen
            .getByRole("link", { name: "Aide et contact" })
            .getAttribute("aria-current"),
    ).toBeNull();
    expect(
        screen
            .getByRole("link", { name: /^Lancer un débat/ })
            .getAttribute("href"),
    ).toBe("/fr/debates/new");
    expect(replace).not.toHaveBeenCalled();
});

test("sur la page d’aide, un membre peut lancer un débat sans redirection automatique", () => {
    pathname.mockReturnValue("/fr/contact");
    saveCreationIntent({ proposition: "Un sujet" });
    render(
        <Header authenticated username="Camille">
            <NewDebateLink />
        </Header>,
    );
    expect(
        screen.getByRole("link", { name: "Aide et contact", current: "page" }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Camille" })).toBeTruthy();
    expect(
        screen
            .getByRole("link", { name: /^Lancer un débat/ })
            .getAttribute("href"),
    ).toBe("/fr/debates/new");
    expect(replace).not.toHaveBeenCalled();
    expect(consumeCreationIntent()?.proposition).toBe("Un sujet");
});

test("sur la page d’aide, un visiteur conserve la navigation publique", () => {
    pathname.mockReturnValue("/fr/contact");
    render(<Header variant="landing" authenticated={false} />);
    expect(
        screen.getByRole("link", { name: "Aide et contact", current: "page" }),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "Se connecter" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /^Lancer/ })).toBeNull();
});

test("l’en-tête sans bouton de création ne consomme pas la demande de création", () => {
    saveCreationIntent({ proposition: "Un sujet" });
    render(<Header authenticated />);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByText("Lancer un débat")).toBeNull();
    expect(screen.getByText("Se déconnecter")).toBeTruthy();
    expect(consumeCreationIntent()?.proposition).toBe("Un sujet");
});

function clickLink(name: string | RegExp, ctrlKey = false) {
    const link = screen.getByRole("link", { name });
    document.addEventListener("click", (event) => event.preventDefault(), {
        once: true,
    });
    fireEvent.click(link, { ctrlKey });
}

test("un visiteur retrouve la création après connexion dans le même onglet", () => {
    const guest = render(<CreationHeader authenticated={false} />);
    clickLink(/^Lancer un débat/);
    guest.unmount();
    render(<CreationHeader authenticated />);
    expect(replace).toHaveBeenCalledWith("/fr/debates/new");
    expect(consumeCreationIntent()).toEqual({ proposition: "" });
});

test("l’en-tête conserve la suggestion pour le formulaire sans l’inscrire dans l’URL", () => {
    const proposition = "Les transports publics devraient être gratuits.";
    saveCreationIntent({ proposition });
    render(
        <StrictMode>
            <CreationHeader authenticated />
        </StrictMode>,
    );
    expect(replace).toHaveBeenCalledWith("/fr/debates/new");
    expect(consumeCreationIntent()).toEqual({ proposition });
    expect(consumeCreationIntent()).toBeNull();
});

test("la connexion simple abandonne la création précédente et un autre onglet ne modifie pas celui-ci", () => {
    render(<CreationHeader authenticated={false} />);
    clickLink(/^Lancer un débat/, true);
    expect(consumeCreationIntent()).toBeNull();
    clickLink(/^Lancer un débat/);
    clickLink("Se connecter");
    expect(consumeCreationIntent()).toBeNull();
});

test("une demande expirée est supprimée", () => {
    const clock = vi.spyOn(Date, "now").mockReturnValue(0);
    saveCreationIntent({});
    clock.mockReturnValue(10 * 60 * 1000);
    expect(consumeCreationIntent()).toBeNull();
    clock.mockReturnValue(0);
    expect(consumeCreationIntent()).toBeNull();
});

test("une entrée illisible ne bloque pas l’Agora", () => {
    saveCreationIntent({});
    const key = sessionStorage.key(0);
    if (!key) throw new Error("Intention absente");
    sessionStorage.setItem(key, "invalide");
    expect(consumeCreationIntent()).toBeNull();
    expect(sessionStorage.getItem(key)).toBeNull();
});

test("sans accès au stockage, les liens et l’Agora restent utilisables", () => {
    vi.spyOn(window, "sessionStorage", "get").mockImplementation(() => {
        throw new DOMException("Accès refusé", "SecurityError");
    });
    const guest = render(<CreationHeader authenticated={false} />);
    clickLink(/^Lancer un débat/);
    clickLink("Se connecter");
    guest.unmount();
    render(<CreationHeader authenticated />);
    expect(screen.queryByRole("dialog")).toBeNull();
});

test("le pseudo du membre donne accès à la déconnexion", async () => {
    render(<Header authenticated username="Camille" />);
    const account = screen.getByRole("button", { name: "Camille" });
    expect(screen.queryByText("Se déconnecter")).toBeNull();
    fireEvent.click(account);
    expect(
        await screen.findByRole("link", { name: "Se déconnecter" }),
    ).toBeTruthy();
});

test("English navigation localizes links and keeps the selected debate when changing language", async () => {
    const route = "/en/agora?debate=123#chat";
    window.history.replaceState(null, "", route);
    pathname.mockReturnValue("/en/agora");
    try {
        render(<Header authenticated={false} />, "en");
        expect(
            screen
                .getByRole("link", { name: "Help & contact" })
                .getAttribute("href"),
        ).toBe("/en/contact");
        expect(
            screen.getByRole("link", { name: "Sign in" }).getAttribute("href"),
        ).toBe("/api/auth/login?lang=en");
        fireEvent.click(
            screen.getByRole("button", { name: /Change language/ }),
        );
        fireEvent.click(
            await screen.findByRole("button", { name: "Français" }),
        );
        expect(replace).toHaveBeenCalledWith("/fr/agora?debate=123#chat", {
            scroll: false,
        });
    } finally {
        window.history.replaceState(null, "", "/");
    }
});
