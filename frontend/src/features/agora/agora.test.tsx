import {
    cleanup,
    fireEvent,
    render,
    screen,
    within,
} from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import AgoraLoading from "@/app/agora/loading";
import type { DebateSummaryDTO } from "@/features/debates/api/debate-summary-dto";
import { toDebateSummary } from "@/features/debates/api/public-feed";
import { MessageThread } from "@/features/debates/components/message-thread";
import { hasFreeSeat } from "@/features/debates/model/feed";
import type { DebateStage } from "@/features/debates/model/types";
import { AgoraExperience } from "./components/agora-experience";
import { AgoraHeader } from "./components/agora-header";
import { loadDemoView } from "./server/demo-source";
import { loadAgoraView } from "./server/live-source";

vi.mock("@kinde-oss/kinde-auth-nextjs/components", () => ({
    LoginLink: () => null,
    LogoutLink: () => null,
}));
const navigate = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
    usePathname: () => "/",
    useSearchParams: () => new URLSearchParams(),
    useRouter: () => ({ refresh: vi.fn(), push: navigate, replace: navigate }),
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

test("Adaptateur — le créateur du sujet figure dans le résumé", () => {
    const view = loadDemoView("direct");
    const { participants, ...core } = view.feed[0];
    const row = {
        ...core,
        creatorId: participants[0].id,
        participantViewList: participants,
    } satisfies DebateSummaryDTO;
    expect(toDebateSummary(row).creatorId).toBe(row.creatorId);
});

test("Invitation — une ligne vide ne garantit aucune place réservable", () => {
    const row = loadDemoView("places").feed[0];
    expect(hasFreeSeat({ ...row, participants: [] })).toBe(false);
});

test("Durée — une place de 90 secondes indique la durée exacte", () => {
    const view = loadDemoView("places");
    if (!view.stage) throw new Error("Exemple incomplet");
    view.stage = {
        ...view.stage,
        format: { ...view.stage.format, turnTimeLimitSeconds: 90 },
    };
    render(<AgoraExperience view={view} />);
    const stage = document.querySelector('[data-ui="stage"]');
    expect(stage?.textContent).toMatch(/1\s*min(?:ute)?\s*30|0?1:30|90\s*s/);
});

test("Réactions — le premier message reste cliquable malgré les trois réactions existantes", () => {
    const view = loadDemoView("direct");
    render(<AgoraExperience view={view} />);
    const row =
        screen.getByText(/Si une équipe de dix/).parentElement?.parentElement;
    if (!row) throw new Error("Réplique non trouvée");
    expect(within(row).queryAllByRole("button").length).toBeGreaterThan(0);
});

test("Recherche — la fermer ne cache pas le filtre en conservant une liste vide", () => {
    render(<AgoraExperience view={loadDemoView("direct")} />);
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

test("Fil — si le lecteur est en bas, une nouvelle bulle haute de 100 px est suivie", () => {
    const view = loadDemoView("direct");
    const stage = view.stage as DebateStage;
    const props = {
        debateId: view.feed[0].id,
        participants: view.feed[0].participants,
        timeZone: view.timeZone,
        interactive: true,
        reactionPalette: stage.reactionPalette,
    };
    const { rerender } = render(
        <MessageThread {...props} messages={stage.messages} />,
    );
    const thread = document.querySelector<HTMLElement>('[data-ui="thread"]');
    if (!thread) throw new Error("Fil non trouvé");
    Object.defineProperties(thread, {
        clientHeight: { configurable: true, get: () => 360 },
        scrollHeight: {
            configurable: true,
            get: () => thread.children.length * 100,
        },
    });
    thread.scrollTop = 40;
    fireEvent.scroll(thread);
    const more = {
        ...stage.messages[0],
        id: "suite",
        at: "2026-12-19T13:06:55Z",
    };
    rerender(<MessageThread {...props} messages={[...stage.messages, more]} />);
    expect(screen.queryByText("Nouveaux messages")).toBeNull();
    expect(thread.scrollTop).toBeGreaterThanOrEqual(140);
});

function localApi(status: 200 | 404 = 200) {
    const view = loadDemoView("direct");
    const rows = view.feed.slice(0, 2).map(({ participants, ...rest }) => ({
        ...rest,
        participantViewList: participants,
    }));
    vi.stubEnv("BACKEND_URL", "http://localhost:8080");
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.stubGlobal(
        "fetch",
        vi.fn(async (input: string | URL | Request) => {
            const path = new URL(input instanceof Request ? input.url : input)
                .pathname;
            if (path === "/api/debates")
                return Response.json({
                    page: 0,
                    size: 20,
                    totalElements: 2,
                    totalPages: 1,
                    content: rows,
                });
            const idx = rows.findIndex((row) => path.endsWith(`/${row.id}`));
            if (idx < 0 || (idx === 0 && status === 404))
                return Response.json(
                    { code: "DEBATE_NOT_FOUND", message: "Sujet absent" },
                    { status: 404 },
                );
            const d = view.feed[idx];
            return Response.json({
                ...d,
                description: `Contexte ${idx}`,
                format: {
                    numberOfTurns: 3 + idx,
                    turnTimeLimitSeconds: 90 + idx * 30,
                },
                participants: d.participants.map((p) => ({
                    ...p,
                    isReady: true,
                })),
            });
        }),
    );
    return rows;
}

test("Témoin — le lien direct charge les règles du second sujet", async () => {
    const [, b] = localApi();
    const view = await loadAgoraView(b.id);
    expect(view.selectedId).toBe(b.id);
    expect(view.stage?.description).toBe("Contexte 1");
    expect(view.stage?.format.numberOfTurns).toBe(4);
});

test("Détail — si un sujet de la liste renvoie 404, il ne reste pas le direct sélectionné", async () => {
    const [a] = localApi(404);
    const view = await loadAgoraView(a.id);
    expect(view.selectedId).not.toBe(a.id);
    expect(view.notice).toBeTruthy();
});

test("Navigation proposée — le second sujet a un lien partageable ou déclenche une navigation Next", async () => {
    const [a, b] = localApi();
    const view = await loadAgoraView(a.id);
    render(<AgoraExperience view={view} />);
    const row = within(screen.getByRole("tabpanel")).getByText(b.proposition);
    const href = row.closest("a")?.getAttribute("href");
    if (!href) fireEvent.click(row);
    const candidates = [
        href,
        ...navigate.mock.calls.map((args) => args[0]),
        window.location.href,
    ];
    expect(
        candidates.some(
            (url) =>
                typeof url === "string" &&
                new URL(url, window.location.href).searchParams.get(
                    "debate",
                ) === b.id,
        ),
    ).toBe(true);
});

test("Témoin — une proposition occupée par deux personnes ne peut plus être rejointe", () => {
    const [row] = loadDemoView("direct").feed;
    expect(hasFreeSeat({ ...row, status: "WAITING_FOR_OPPONENT" })).toBe(false);
});

test("Réactions — seul un mouvement réel de la bulle referme la palette au défilement", () => {
    render(<AgoraExperience view={loadDemoView("direct")} />);
    const bubble = screen.getByText(/Si une équipe de dix/).parentElement;
    if (!bubble) throw new Error("Bulle absente");
    const geometry = vi
        .spyOn(bubble, "getBoundingClientRect")
        .mockReturnValue(new DOMRect(30, 80, 200, 90));
    const palette = () =>
        screen.queryByRole("group", { name: "Palette de réactions" });
    fireEvent.click(
        screen.getAllByRole("button", {
            name: "Ajouter une réaction à ce message",
        })[0],
    );
    fireEvent.scroll(window);
    expect(palette()).not.toBeNull();
    geometry.mockReturnValue(new DOMRect(30, 35, 200, 90));
    fireEvent.scroll(window);
    expect(palette()).toBeNull();
});
