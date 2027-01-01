import {
    act,
    cleanup,
    fireEvent,
    screen,
    waitFor,
    within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import AgoraLoading from "@/app/[locale]/agora/loading";
import type { DebateDetails } from "@/features/debates/model/debate-details";
import type { DebateSummary } from "@/features/debates/model/debate-summary";
import { render } from "@/test/render";
import { loadDebatesPage } from "./actions/load-debates-page";
import { Agora } from "./components/agora";
import { AgoraError } from "./components/agora-error";

import type { AgoraData } from "./model/agora-data";

vi.mock("@/features/debates/hooks/use-debate-events", () => ({
    useDebateEvents: () => false,
}));
vi.mock("@/features/debates/hooks/use-message-history", () => ({
    useMessageHistory: () => ({ messages: [], loading: false }),
}));
const navigate = vi.hoisted(() => vi.fn());
const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", async (importOriginal) => ({
    ...(await importOriginal<typeof import("next/navigation")>()),
    usePathname: () => "/",
    useSearchParams: () => new URLSearchParams(),
    useRouter: () => ({ refresh, push: navigate, replace: navigate }),
}));
vi.mock("./actions/load-debates-page", () => ({ loadDebatesPage: vi.fn() }));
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
    ).toBe("/fr");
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
function detail(row: DebateSummary): DebateDetails {
    return {
        ...row,
        creatorId: "alice",
        participants: row.participants.map((p) => ({ ...p, isReady: true })),
        description: "Le contexte de la discussion.",
        format: { numberOfTurns: 3, turnTimeLimitSeconds: 90 },
    };
}

function mockViewport(width: number) {
    const queries = new Map<number, EventTarget & { matches: boolean }>();
    vi.stubGlobal("matchMedia", (media: string) => {
        const match = media.match(/^\(min-width:\s*([\d.]+)(rem|px)\)$/);
        const limit = match
            ? Number(match[1]) * (match[2] === "rem" ? 16 : 1)
            : Infinity;
        let query = queries.get(limit);
        if (!query) {
            query = Object.assign(new EventTarget(), {
                matches: width >= limit,
            });
            queries.set(limit, query);
        }
        return query;
    });
    return (next: number) => {
        act(() => {
            width = next;
            for (const [limit, query] of queries) {
                const matches = width >= limit;
                if (query.matches === matches) continue;
                query.matches = matches;
                query.dispatchEvent(new Event("change"));
            }
        });
    };
}

const fetchDetail = vi.fn<typeof fetch>();
beforeEach(() => {
    mockViewport(1360);
    window.history.replaceState(null, "", "/fr/agora");
    vi.stubGlobal("fetch", fetchDetail.mockReset());
});

const view: AgoraData = {
    debates: [first, second],
    selectedDebate: detail(first),
    requestedDebateId: null,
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
        <Agora
            authenticated={false}
            initialData={{
                ...view,
                debates: [waiting],
                selectedDebate: detail(waiting),
                total: 1,
            }}
        />,
    );
    expect(screen.getByText("1 min 30 s")).toBeTruthy();
    expect(
        screen
            .getByRole("link", { name: "Voir la proposition" })
            .getAttribute("href"),
    ).toBe(`/fr/debates/${first.id}`);
});

test("une fiche sans détail ne présente aucun format inventé", () => {
    render(
        <Agora
            authenticated={false}
            initialData={{ ...view, selectedDebate: first }}
        />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Contexte du direct" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.queryByText("Les règles")).toBeNull();
    expect(screen.getByText("Les camps")).toBeTruthy();
});

test("un avis reste privé et peut être effacé tant que la page reste ouverte", async () => {
    render(<Agora authenticated={false} initialData={view} />);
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

async function openMobileList() {
    const resize = mockViewport(390);
    render(<Agora authenticated={false} initialData={view} />);
    const opener = screen.getByRole("button", { name: "Tous les débats" });
    fireEvent.click(opener);
    const dialog = within(
        await screen.findByRole("dialog", { name: "Les débats" }),
    );
    const back = dialog.getByRole("button", { name: "Retour au débat" });
    const search = dialog.getByRole("button", {
        name: "Rechercher dans les débats",
    });
    await waitFor(() => expect(document.activeElement).toBe(back));
    return { opener, dialog, back, search, resize };
}

test("passer sur desktop transfère le filtre à la colonne et le garde après la sélection", async () => {
    fetchDetail.mockResolvedValueOnce(Response.json(detail(second)));
    const { dialog, search, resize } = await openMobileList();
    fireEvent.click(search);
    fireEvent.change(dialog.getByRole("searchbox"), {
        target: { value: "transports" },
    });
    resize(1023);
    expect(dialog.getByDisplayValue("transports")).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
    resize(1024);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const desktopField = screen.getByRole("searchbox");
    expect(screen.getByDisplayValue("transports")).toBe(desktopField);
    expect(document.activeElement).toBe(desktopField);
    clickRow(second);
    await screen.findByText("Mon avis");
    expect(screen.getByDisplayValue("transports")).toBe(desktopField);
    expect(
        within(screen.getByRole("tabpanel")).queryByText(first.proposition),
    ).toBeNull();
    desktopField.focus();
    fireEvent.keyDown(desktopField, { key: "Escape" });
    expect(document.activeElement).toBe(
        screen.getByRole("button", { name: "Rechercher dans la liste" }),
    );
    resize(390);
    expect(screen.queryByRole("dialog")).toBeNull();
});

test("la liste laisse le menu accessible et empêche d’agir sur le débat en arrière-plan", async () => {
    const { back, opener, dialog, search } = await openMobileList();
    const opinion = { name: "Donner mon avis sur ce direct" };
    expect(screen.queryByRole("button", opinion)).toBeNull();
    expect(
        screen.queryByRole("button", { name: "Tous les débats" }),
    ).toBeNull();
    fireEvent.click(search);
    fireEvent.change(dialog.getByRole("searchbox"), {
        target: { value: "musées" },
    });
    const menu = screen.getByRole("button", { name: "Ouvrir le menu" });
    fireEvent.click(menu);
    const drawer = within(await screen.findByRole("dialog", { name: "Menu" }));
    expect(drawer.getByRole("link", { name: "Aide et contact" })).toBeTruthy();
    fireEvent.click(drawer.getByRole("button", { name: "Fermer le menu" }));
    await waitFor(() =>
        expect(screen.queryByRole("dialog", { name: "Menu" })).toBeNull(),
    );
    expect(dialog.getByDisplayValue("musées")).toBeTruthy();
    expect(dialog.queryByText(second.proposition)).toBeNull();
    fireEvent.click(back);
    await waitFor(() => expect(document.activeElement).toBe(opener));
    expect(screen.getByRole("button", opinion)).toBeTruthy();
});

test.each([
    { authenticated: false, href: "/api/auth/login?lang=fr" },
    { authenticated: true, href: "/fr/debates/new" },
])("la liste ouverte automatiquement donne accès au menu et à la création (membre $authenticated)", async ({
    authenticated,
    href,
}) => {
    mockViewport(360);
    const waiting: DebateSummary = {
        ...first,
        status: "WAITING_FOR_OPPONENT",
        participants: first.participants.slice(0, 1),
    };
    render(
        <Agora
            authenticated={authenticated}
            initialData={{
                ...view,
                debates: [waiting],
                selectedDebate: detail(waiting),
                total: 1,
            }}
        />,
    );
    const list = within(
        await screen.findByRole("dialog", { name: "Les débats" }),
    );
    expect(list.getByRole("tab", { selected: true }).textContent).toBe(
        "À rejoindre",
    );
    expect(
        screen.getByRole("link", { name: /^Lancer/ }).getAttribute("href"),
    ).toBe(href);
    fireEvent.click(screen.getByRole("button", { name: "Ouvrir le menu" }));
    const menu = within(await screen.findByRole("dialog", { name: "Menu" }));
    expect(
        menu.getByRole("link", {
            name: authenticated ? "Se déconnecter" : "Se connecter",
        }),
    ).toBeTruthy();
});

test("sur mobile, effacer la saisie garde le champ ouvert et fermer la recherche garde la liste", async () => {
    const { dialog, search } = await openMobileList();
    expect(dialog.queryByRole("searchbox")).toBeNull();
    const url = window.location.href;
    const historyLength = window.history.length;

    fireEvent.click(search);
    const input = dialog.getByRole("searchbox");
    expect(document.activeElement).toBe(input);
    fireEvent.change(input, { target: { value: "transports" } });
    expect(dialog.getByText(second.proposition)).toBeTruthy();
    expect(dialog.queryByText(first.proposition)).toBeNull();

    const clear = dialog.getByRole("button", { name: "Effacer la saisie" });
    clear.focus();
    fireEvent.click(clear);
    expect(document.activeElement).toBe(input);
    expect(dialog.getByDisplayValue("")).toBe(input);
    expect(dialog.getByText(first.proposition)).toBeTruthy();

    fireEvent.change(input, { target: { value: "transports" } });
    fireEvent.click(
        dialog.getByRole("button", { name: "Fermer la recherche" }),
    );
    expect(dialog.queryByRole("searchbox")).toBeNull();
    expect(document.activeElement).toBe(search);
    expect(dialog.getByRole("button", { current: true }).textContent).toContain(
        first.proposition,
    );
    expect(dialog.getByText(second.proposition)).toBeTruthy();
    expect(window.location.href).toBe(url);
    expect(window.history.length).toBe(historyLength);
    expect(navigate).not.toHaveBeenCalled();
    expect(fetchDetail).not.toHaveBeenCalled();

    fireEvent.click(search);
    expect(dialog.getByDisplayValue("")).toBe(dialog.getByRole("searchbox"));
});

test("sur mobile, la recherche suit les onglets et Échap ferme d’abord la recherche puis la liste", async () => {
    const { opener, dialog, search } = await openMobileList();
    fireEvent.click(search);
    fireEvent.change(dialog.getByRole("searchbox"), {
        target: { value: "transports" },
    });
    const tab = dialog.getByRole("tab", { name: "Terminés" });
    fireEvent.click(tab);
    expect(dialog.getByDisplayValue("transports")).toBeTruthy();
    fireEvent.keyDown(tab, { key: "Escape" });
    expect(dialog.queryByRole("searchbox")).toBeNull();
    expect(dialog.getByRole("tab", { selected: true })).toBe(tab);
    expect(document.activeElement).toBe(search);
    fireEvent.keyDown(search, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(opener));
});

test("la flèche revient au débat sans changer la sélection ni conserver le filtre mobile", async () => {
    const { opener, dialog, search, back } = await openMobileList();
    fireEvent.click(search);
    const input = dialog.getByRole("searchbox");
    fireEvent.keyDown(input, { key: "Escape" });
    expect(document.activeElement).toBe(search);
    fireEvent.click(search);
    fireEvent.change(dialog.getByRole("searchbox"), {
        target: { value: "transports" },
    });
    fireEvent.click(back);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(opener));
    expect(window.location.search).toBe("");
    expect(fetchDetail).not.toHaveBeenCalled();
    fireEvent.click(opener);
    const reopened = within(await screen.findByRole("dialog"));
    expect(reopened.queryByRole("searchbox")).toBeNull();
    expect(
        reopened.getByRole("button", { current: true }).textContent,
    ).toContain(first.proposition);
});

test("depuis la fin d’une archive, revenir sans changer de débat conserve la position de lecture", async () => {
    mockViewport(390);
    vi.stubGlobal("scrollY", 500);
    const scrollTo = vi.fn();
    vi.stubGlobal("scrollTo", scrollTo);
    const archive = { ...first, status: "DONE" } as const;
    render(
        <Agora
            authenticated={false}
            initialData={{
                ...view,
                selectedDebate: detail(archive),
                debates: [archive, second],
            }}
        />,
    );
    const opener = screen.getByRole("button", { name: "Retour aux débats" });
    opener.focus();
    fireEvent.click(opener);
    fireEvent.click(
        await screen.findByRole("button", { name: "Retour au débat" }),
    );
    expect(scrollTo).not.toHaveBeenCalled();
    await waitFor(() => expect(document.activeElement).toBe(opener));
});

test("choisir un résultat mobile ouvre le débat et réinitialise la recherche", async () => {
    fetchDetail.mockResolvedValueOnce(Response.json(detail(second)));
    const { opener, dialog, search } = await openMobileList();
    vi.stubGlobal("scrollY", 500);
    const scrollTo = vi.fn();
    vi.stubGlobal("scrollTo", scrollTo);
    fireEvent.click(search);
    fireEvent.change(dialog.getByRole("searchbox"), {
        target: { value: "transports" },
    });
    fireEvent.click(dialog.getByText(second.proposition));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(window.location.search).toBe(`?debate=${second.id}`);
    await screen.findByText("Mon avis");
    fireEvent.click(opener);
    const reopened = within(await screen.findByRole("dialog"));
    expect(reopened.queryByRole("searchbox")).toBeNull();
    expect(reopened.getByText(first.proposition)).toBeTruthy();
    expect(
        reopened.getByRole("button", { current: true }).textContent,
    ).toContain(second.proposition);
});

test("Recherche — la fermer ne cache pas le filtre en conservant une liste vide", () => {
    render(<Agora authenticated={false} initialData={view} />);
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

function clickRow(row: DebateSummary) {
    fireEvent.click(
        within(screen.getByRole("tabpanel")).getByText(row.proposition),
    );
}

test("un clic charge uniquement le détail et garde une URL partageable", async () => {
    fetchDetail.mockResolvedValueOnce(Response.json(detail(second)));
    render(<Agora authenticated={false} initialData={view} />);
    clickRow(first);
    expect(fetchDetail).not.toHaveBeenCalled();
    clickRow(second);
    expect(window.location.search).toBe(`?debate=${second.id}`);
    await screen.findByText("Mon avis");
    clickRow(second);
    expect(fetchDetail).toHaveBeenCalledExactlyOnceWith(
        `/api/agora/debates/${second.id}`,
        { signal: expect.any(AbortSignal) },
    );
    expect(navigate).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    expect(loadDebatesPage).not.toHaveBeenCalled();
});

test("une réponse tardive ne remplace jamais le dernier choix", async () => {
    let finish!: (response: Response) => void;
    fetchDetail
        .mockReturnValueOnce(
            new Promise((resolve) => {
                finish = resolve;
            }),
        )
        .mockResolvedValueOnce(Response.json(detail(first)));
    render(<Agora authenticated={false} initialData={view} />);
    clickRow(second);
    clickRow(first);
    expect(fetchDetail.mock.calls[0][1]?.signal?.aborted).toBe(true);
    await screen.findByText("Mon avis");
    await act(async () =>
        finish(Response.json(detail({ ...second, status: "DONE" }))),
    );
    expect(screen.getByText("Mon avis")).toBeTruthy();
    expect(window.location.search).toBe(`?debate=${first.id}`);
    expect(fetchDetail).toHaveBeenCalledTimes(2);
});

test("un échec temporaire laisse le résumé et permet de relire ce seul débat", async () => {
    fetchDetail
        .mockRejectedValueOnce(new Error("offline"))
        .mockResolvedValueOnce(
            Response.json(detail({ ...second, status: "DONE" })),
        );
    render(<Agora authenticated={false} initialData={view} />);
    clickRow(second);
    fireEvent.click(await screen.findByText("Réessayer"));
    await screen.findByText("Débat terminé");
    expect(fetchDetail).toHaveBeenCalledTimes(2);
    expect(screen.queryByText("Réessayer")).toBeNull();
    expect(
        await screen.findByRole("tab", { name: "Terminés", selected: true }),
    ).toBeTruthy();
    expect(refresh).not.toHaveBeenCalled();
});

test.each([
    404, 410,
])("un débat indisponible (%i) quitte la liste sans ouvrir un autre sujet", async (status) => {
    fetchDetail.mockResolvedValueOnce(new Response(null, { status }));
    render(<Agora authenticated={false} initialData={view} />);
    clickRow(second);
    expect(
        await screen.findByText(/Ce débat n’est plus disponible/),
    ).toBeTruthy();
    expect(screen.queryByText(second.proposition)).toBeNull();
    expect(fetchDetail).toHaveBeenCalledTimes(1);
});

test("l’historique restaure le choix initial sans ajouter une entrée", async () => {
    fetchDetail
        .mockResolvedValueOnce(Response.json(detail(second)))
        .mockResolvedValueOnce(Response.json(detail(first)));
    render(<Agora authenticated={false} initialData={view} />);
    clickRow(second);
    await screen.findByText("Mon avis");
    window.history.replaceState(null, "", "/fr/agora");
    fireEvent(window, new PopStateEvent("popstate"));
    await screen.findByText("Mon avis");
    expect(fetchDetail).toHaveBeenLastCalledWith(
        `/api/agora/debates/${first.id}`,
        expect.anything(),
    );
    expect(window.location.search).toBe("");
});

test("revenir d’une autre page restaure le choix qui a suivi le rendu serveur", async () => {
    window.history.replaceState(null, "", `/fr/agora?debate=${second.id}`);
    fetchDetail.mockResolvedValueOnce(Response.json(detail(second)));
    render(<Agora authenticated={false} initialData={view} />);
    await screen.findByText("Mon avis");
    expect(fetchDetail).toHaveBeenCalledExactlyOnceWith(
        `/api/agora/debates/${second.id}`,
        expect.anything(),
    );
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
        second.proposition,
    );
});

test("l’hydratation conserve le repli du serveur pour un lien indisponible", () => {
    window.history.replaceState(null, "", `/fr/agora?debate=${second.id}`);
    render(
        <Agora
            authenticated={false}
            initialData={{
                ...view,
                debates: [first],
                requestedDebateId: second.id,
                notice: "Ce débat est indisponible.",
            }}
        />,
    );
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
        first.proposition,
    );
    expect(fetchDetail).not.toHaveBeenCalled();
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
        <Agora
            authenticated={false}
            initialData={{ ...view, debates: [first], nextPageIndex: 3 }}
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

test("un débat en préparation est visible et consultable dans En direct", () => {
    const ready: DebateSummary = { ...second, status: "WAITING_FOR_READY" };
    render(
        <Agora
            authenticated
            initialData={{
                ...view,
                debates: [ready],
                selectedDebate: detail(ready),
                total: 1,
            }}
        />,
    );
    const list = within(screen.getByRole("tabpanel"));
    expect(screen.getByRole("tab", { selected: true }).textContent).toBe(
        "En direct",
    );
    expect(list.getByText("En préparation")).toBeTruthy();
    expect(
        list
            .getByText(ready.proposition)
            .closest("button")
            ?.getAttribute("aria-current"),
    ).toBe("true");
    expect(
        screen
            .getByRole("link", { name: "Voir la fiche du débat" })
            .getAttribute("href"),
    ).toBe(`/fr/debates/${ready.id}`);
    expect(screen.queryByText(/Aucun débat/)).toBeNull();
    expect(screen.queryByText("Mon avis")).toBeNull();
    expect(screen.getByText("Lancer un débat")).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "À rejoindre" }));
    expect(list.queryByText(ready.proposition)).toBeNull();
});

test("une recherche retrouve une préparation après les directs, même après pagination", async () => {
    const ready: DebateSummary = { ...second, status: "WAITING_FOR_READY" };
    vi.mocked(loadDebatesPage).mockResolvedValueOnce({
        data: { feed: [ready], total: 2, nextPageIndex: null },
    });
    render(
        <Agora
            authenticated={false}
            initialData={{ ...view, debates: [first], nextPageIndex: 3 }}
        />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Charger la suite" }));
    const list = within(screen.getByRole("tabpanel"));
    await list.findByText("En préparation");
    expect(list.getAllByRole("button")[1].textContent).toContain(
        ready.proposition,
    );
    fireEvent.click(
        screen.getByRole("button", { name: "Rechercher dans la liste" }),
    );
    fireEvent.change(screen.getByRole("searchbox"), {
        target: { value: "transports" },
    });
    expect(list.queryByText(first.proposition)).toBeNull();
    fetchDetail.mockResolvedValueOnce(Response.json(detail(ready)));
    fireEvent.click(list.getByText(ready.proposition));
    await screen.findByText(/les deux participants seront prêts/);
    expect(window.location.search).toBe(`?debate=${ready.id}`);
    expect(screen.getByRole("searchbox")).toHaveProperty("value", "transports");
    expect(loadDebatesPage).toHaveBeenCalledTimes(1);
});

test("la sélection suit la préparation, le direct et la fin du même débat", () => {
    const show = (status: DebateSummary["status"]) => (
        <Agora
            authenticated={false}
            initialData={{
                ...view,
                debates: [{ ...first, status }],
                selectedDebate: detail({ ...first, status }),
            }}
        />
    );
    const { rerender } = render(show("WAITING_FOR_READY"));
    expect(screen.getByText(/les deux participants seront prêts/)).toBeTruthy();
    rerender(show("ONGOING"));
    expect(screen.getByText("Mon avis")).toBeTruthy();
    rerender(show("DONE"));
    expect(screen.getByRole("tab", { selected: true }).textContent).toBe(
        "Terminés",
    );
    expect(screen.queryByText("En préparation")).toBeNull();
});

test("un seul message par onglet vide et un lien explicite vers les débats disponibles", () => {
    const done = { ...first, status: "DONE" as const };
    render(
        <Agora
            authenticated={false}
            initialData={{
                ...view,
                debates: [done],
                selectedDebate: detail(done),
                total: 1,
            }}
        />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "En direct" }));
    expect(screen.getAllByText(/Aucun débat/)).toHaveLength(1);
    expect(
        screen.getByText("Aucun débat en direct pour le moment."),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "À rejoindre" }));
    expect(screen.getAllByText(/Aucun débat/)).toHaveLength(1);
    expect(
        screen.getByText("Aucun débat à rejoindre pour le moment."),
    ).toBeTruthy();
    fireEvent.click(
        screen.getByRole("button", { name: "Voir les débats terminés" }),
    );
    expect(document.activeElement).toBe(
        screen.getByRole("tab", { name: "Terminés", selected: true }),
    );
    expect(screen.queryByText(/Aucun débat/)).toBeNull();
    expect(fetchDetail).not.toHaveBeenCalled();
});
