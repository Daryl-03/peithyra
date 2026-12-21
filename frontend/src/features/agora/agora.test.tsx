import {
    cleanup,
    fireEvent,
    render,
    screen,
    within,
} from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import AgoraLoading from "@/app/agora/loading";
import type { DebateSummary } from "@/features/debates/model/debate-summary";
import type { DebateFeed } from "@/features/debates/model/feed";
import { loadDebatesPage } from "./actions/load-debates-page";
import { AgoraError, AgoraExperience } from "./components/agora-experience";
import { AgoraHeader } from "./components/agora-header";

vi.mock("@kinde-oss/kinde-auth-nextjs/components", () => ({
    LoginLink: () => null,
    LogoutLink: () => null,
}));
const navigate = vi.hoisted(() => vi.fn());
const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
    usePathname: () => "/",
    useSearchParams: () => new URLSearchParams(),
    useRouter: () => ({ refresh, push: navigate, replace: navigate }),
}));
vi.mock("./actions/load-debates-page", () => ({ loadDebatesPage: vi.fn() }));
vi.mock("@/features/agora/components/new-debate-form", () => ({
    NewDebateForm: () => null,
}));
afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    navigate.mockClear();
    refresh.mockClear();
    vi.mocked(loadDebatesPage).mockReset();
});

test("Chargement de l’Agora — le retour à l’accueil reste accessible et la scène indique son état", () => {
    render(<AgoraLoading />);
    expect(
        screen
            .getByRole("link", { name: "Peithyra, accueil" })
            .getAttribute("href"),
    ).toBe("/");
    const main = within(screen.getByRole("main"));
    expect(main.getByRole("status").textContent).toMatch(
        /Chargement des débats/,
    );
    expect(
        main
            .getByRole("region", { name: "Débat en cours de chargement" })
            .getAttribute("aria-busy"),
    ).toBe("true");
});

test("Création membre — le déclencheur du dialogue est un bouton natif", () => {
    render(<AgoraHeader authenticated />);
    const trigger = screen.getByText("Lancer un débat").closest("button");
    expect(trigger).toBeInstanceOf(HTMLButtonElement);
});

const first: DebateSummary = {
    id: "00000000-0000-4000-8000-000000000001",
    proposition: "Les musées devraient être gratuits.",
    createdAt: "2026-01-01T10:00:00Z",
    status: "ONGOING",
    participants: [
        { id: "alice", username: "Alice", side: "FOR" },
        { id: "bob", username: "Bob", side: "AGAINST" },
    ],
};
const second: DebateSummary = {
    ...first,
    id: "00000000-0000-4000-8000-000000000002",
    proposition: "Les transports devraient être gratuits.",
};
const view: DebateFeed = {
    feed: [first, second],
    selectedId: first.id,
    details: {
        description: "Le contexte de la discussion.",
        format: { numberOfTurns: 3, turnTimeLimitSeconds: 90 },
    },
    total: 2,
    nextPageIndex: null,
    notice: null,
};

test("une place libre affiche le temps par réponse et un lien vers la fiche", () => {
    const waiting: DebateSummary = {
        ...first,
        status: "WAITING_FOR_OPPONENT",
        participants: first.participants.slice(0, 1),
    };
    render(
        <AgoraExperience
            authenticated={false}
            view={{ ...view, feed: [waiting], total: 1 }}
        />,
    );
    expect(screen.getByText("1 min 30 s")).toBeTruthy();
    expect(
        screen
            .getByRole("link", { name: "Voir la proposition" })
            .getAttribute("href"),
    ).toBe(`/debates/${first.id}`);
});

test("une fiche sans détail ne présente aucun format inventé", () => {
    render(
        <AgoraExperience
            authenticated={false}
            view={{ ...view, details: null }}
        />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Contexte du direct" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.queryByText("Les règles")).toBeNull();
    expect(screen.getByText("Les camps")).toBeTruthy();
});

test("un avis reste privé et peut être effacé tant que la page reste ouverte", async () => {
    render(<AgoraExperience authenticated={false} view={view} />);
    const open = () =>
        fireEvent.click(
            screen.getByRole("button", {
                name: "Donner mon avis sur ce direct",
            }),
        );
    open();
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.click(dialog.getByText("Pour"));
    fireEvent.click(
        dialog.getByRole("button", { name: "Enregistrer mon avis" }),
    );
    open();
    fireEvent.click(
        await screen.findByRole("button", { name: "Effacer mon avis" }),
    );
    open();
    expect(
        screen.queryByRole("button", { name: "Effacer mon avis" }),
    ).toBeNull();
    expect(navigate).not.toHaveBeenCalled();
});

test("Recherche — la fermer ne cache pas le filtre en conservant une liste vide", () => {
    render(<AgoraExperience authenticated={false} view={view} />);
    fireEvent.click(
        screen.getByRole("button", { name: "Rechercher dans la liste" }),
    );
    const field = screen.getByRole("searchbox");
    fireEvent.change(field, { target: { value: "zzzzzzzz" } });
    fireEvent.keyDown(field, { key: "Escape" });
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(
        within(screen.getByRole("tabpanel")).queryByText(/musées/),
    ).not.toBeNull();
});

test("la sélection d’un sujet produit un lien partageable", () => {
    render(<AgoraExperience authenticated={false} view={view} />);
    fireEvent.click(
        within(screen.getByRole("tabpanel")).getByText(second.proposition),
    );
    expect(navigate).toHaveBeenCalledWith(`/agora?debate=${second.id}`, {
        scroll: false,
    });
});

test("en cas d’erreur la tentative suivante recharge la page", () => {
    render(<AgoraError authenticated={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    expect(refresh).toHaveBeenCalledTimes(1);
});

test("un échec de pagination laisse la liste intacte et permet de réessayer", async () => {
    vi.mocked(loadDebatesPage)
        .mockRejectedValueOnce(new Error("hors ligne"))
        .mockResolvedValueOnce({
            data: { feed: [first, second], total: 2, nextPageIndex: null },
        });
    render(
        <AgoraExperience
            authenticated={false}
            view={{ ...view, feed: [first], nextPageIndex: 3 }}
        />,
    );
    const loadMore = () =>
        fireEvent.click(
            screen.getByRole("button", { name: "Charger la suite" }),
        );
    loadMore();
    expect(
        await screen.findByText(/chargement de la suite a échoué/),
    ).toBeTruthy();
    const list = within(screen.getByRole("tabpanel"));
    expect(list.getByText(first.proposition)).toBeTruthy();
    loadMore();
    expect(await list.findByText(second.proposition)).toBeTruthy();
    expect(list.getAllByText(first.proposition)).toHaveLength(1);
    expect(screen.queryByText("Charger la suite")).toBeNull();
    expect(loadDebatesPage).toHaveBeenNthCalledWith(2, { page: 3 });
});
