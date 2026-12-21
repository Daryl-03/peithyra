import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, expect, test, vi } from "vitest";
import {
    clearCreationIntent,
    consumeCreationIntent,
    saveCreationIntent,
} from "@/features/debates/components/creation/debate-creation-intent";
import { AgoraHeader } from "./components/agora-header";

vi.mock("@/features/debates/actions/create-debate", () => ({
    createDebate: vi.fn(),
}));

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    clearCreationIntent();
});

function clickLink(name: string | RegExp, ctrlKey = false) {
    const link = screen.getByRole("link", { name });
    document.addEventListener("click", (event) => event.preventDefault(), {
        once: true,
    });
    fireEvent.click(link, { ctrlKey });
}

test("un visiteur qui demande à créer retrouve le formulaire vide une seule fois après connexion", async () => {
    const guest = render(<AgoraHeader authenticated={false} />);
    clickLink(/^Lancer un débat/);
    expect(screen.queryByRole("dialog")).toBeNull();
    guest.unmount();

    const member = render(
        <StrictMode>
            <AgoraHeader authenticated />
        </StrictMode>,
    );
    const field = await screen.findByLabelText<HTMLInputElement>("Proposition");
    expect(field.value).toBe("");
    member.unmount();
    render(<AgoraHeader authenticated />);
    expect(screen.queryByRole("dialog")).toBeNull();
});

test("seule la première ouverture reprend la proposition suggérée", async () => {
    const proposition = "Les transports publics devraient être gratuits.";
    saveCreationIntent({ proposition });
    render(<AgoraHeader authenticated />);
    expect(
        (await screen.findByLabelText<HTMLInputElement>("Proposition")).value,
    ).toBe(proposition);
    expect(consumeCreationIntent()).toBeNull();
});

test("la connexion simple abandonne la création précédente et un autre onglet ne modifie pas celui-ci", () => {
    render(<AgoraHeader authenticated={false} />);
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
    const guest = render(<AgoraHeader authenticated={false} />);
    clickLink(/^Lancer un débat/);
    clickLink("Se connecter");
    guest.unmount();
    render(<AgoraHeader authenticated />);
    expect(screen.queryByRole("dialog")).toBeNull();
});
