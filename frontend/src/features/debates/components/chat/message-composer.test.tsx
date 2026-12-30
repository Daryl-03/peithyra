import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { beginLanguageChange } from "@/i18n/language-draft";
import type { Locale } from "@/i18n/routing";
import { render } from "@/test/render";
import { MessageComposer } from "./message-composer";

const { sendMessage, endTurn } = vi.hoisted(() => ({
    sendMessage: vi.fn(),
    endTurn: vi.fn(),
}));
vi.mock("../../actions/live-debate", () => ({ sendMessage, endTurn }));

function setup({
    locale = "fr",
    debateId = "id",
    turnNumber = 2,
    interventionNumber = 2,
    deadline = Date.now() + 1000,
}: {
    locale?: Locale;
    debateId?: string;
    turnNumber?: number;
    interventionNumber?: number;
    deadline?: number;
} = {}) {
    const turn = {
        turnNumber,
        interventionNumber,
        startedAt: new Date().toISOString(),
    };
    const onHandover = vi.fn();
    const onSent = vi.fn();
    const view = render(
        <MessageComposer
            debateId={debateId}
            turn={turn}
            deadline={deadline}
            offset={0}
            expired={deadline <= Date.now()}
            onSent={onSent}
            onHandover={onHandover}
        />,
        locale,
    );
    return {
        ...view,
        onHandover,
        onSent,
        write: (value: string) =>
            fireEvent.change(screen.getByRole("textbox"), {
                target: { value },
            }),
        pass: screen.getByRole("button", {
            name: locale === "fr" ? "Passer la parole" : "Pass the turn",
        }),
        send: screen.getByRole("button", {
            name: locale === "fr" ? "Envoyer" : "Send",
        }),
    };
}
beforeEach(() => {
    vi.useFakeTimers();
    sendMessage.mockResolvedValue({ data: { success: true } });
    endTurn.mockResolvedValue({ data: { success: true } });
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.resetAllMocks();
});

test("un brouillon bloque le passage de parole puis part une seule fois à zéro", async () => {
    const { write, pass, onSent } = setup();
    write("  dernière réponse  ");
    expect(pass).toHaveProperty("disabled", true);
    await act(() => vi.advanceTimersByTimeAsync(999));
    expect(sendMessage).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(1500));
    expect(sendMessage).toHaveBeenCalledExactlyOnceWith({
        debateId: "id",
        content: "dernière réponse",
    });
    expect(onSent).toHaveBeenCalledTimes(1);
});

test("plusieurs messages peuvent partir dans la même intervention, puis le passage identifie ce tour", async () => {
    const { write, pass, send, onHandover } = setup();
    for (const text of ["Un", "Deux"]) {
        write(text);
        await act(async () => {
            fireEvent.click(send);
        });
    }
    await act(async () => {
        fireEvent.click(pass);
    });
    expect(endTurn).toHaveBeenCalledExactlyOnceWith({
        debateId: "id",
        turnNumber: 2,
        interventionNumber: 2,
    });
    expect(onHandover).toHaveBeenCalledTimes(1);
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(sendMessage).toHaveBeenCalledTimes(2);
});

test("une requête manuelle encore en vol à zéro ne part pas en double", async () => {
    sendMessage.mockReturnValue(new Promise(() => {}));
    const { write, send } = setup();
    write("Réponse");
    fireEvent.click(send);
    await act(() => vi.advanceTimersByTimeAsync(1200));
    expect(sendMessage).toHaveBeenCalledTimes(1);
});

test("un onglet réveillé après la fenêtre de grâce ne renvoie pas son brouillon", async () => {
    const { write } = setup();
    write("Réponse");
    vi.setSystemTime(Date.now() + 3000);
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(sendMessage).not.toHaveBeenCalled();
});

test("une tentative manuelle non confirmée n’est pas répétée à l’échéance", async () => {
    sendMessage.mockRejectedValueOnce(new Error("network"));
    const { write, send } = setup();
    write("Message");
    await act(async () => {
        fireEvent.click(send);
    });
    expect(screen.getByRole("alert").textContent).toContain("non confirmé");
    await act(() => vi.advanceTimersByTimeAsync(1200));
    expect(sendMessage).toHaveBeenCalledTimes(1);
});

test("le changement de langue conserve la dernière saisie et une seule échéance", async () => {
    const deadline = Date.now() + 1000;
    const source = setup({ deadline });
    source.write("Début");
    beginLanguageChange("en");
    source.write("Début de réponse…");
    await act(() => vi.advanceTimersByTimeAsync(400));
    source.unmount();
    setup({ locale: "en", deadline });
    expect(screen.getByRole("textbox")).toHaveProperty(
        "value",
        "Début de réponse…",
    );
    await act(() => vi.advanceTimersByTimeAsync(599));
    expect(sendMessage).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(500));
    expect(sendMessage).toHaveBeenCalledExactlyOnceWith({
        debateId: "id",
        content: "Début de réponse…",
    });
    expect(screen.getByRole("textbox")).toHaveProperty("value", "");
});

test.each([
    { debateId: "different" },
    { turnNumber: 3 },
    { interventionNumber: 4 },
    { deadline: 0 },
])("aucun brouillon ni envoi hors du créneau initial %j", async (change) => {
    const source = setup();
    source.write("Ce texte doit rester privé");
    beginLanguageChange("en");
    source.unmount();
    setup({ locale: "en", ...change });
    expect(screen.getByRole("textbox")).toHaveProperty("value", "");
    await act(() => vi.advanceTimersByTimeAsync(1200));
    expect(sendMessage).not.toHaveBeenCalled();
});

test("une tentative non confirmée reste éditable sans renvoi automatique après traduction", async () => {
    sendMessage.mockRejectedValueOnce(new Error("network"));
    const source = setup();
    source.write("Réponse");
    await act(async () => {
        fireEvent.click(source.send);
    });
    beginLanguageChange("en");
    source.unmount();
    setup({ locale: "en" });
    expect(screen.getByRole("textbox")).toHaveProperty("value", "Réponse");
    expect(screen.getByRole("alert")).toBeTruthy();
    await act(() => vi.advanceTimersByTimeAsync(1200));
    expect(sendMessage).toHaveBeenCalledTimes(1);
});

test("un message envoyé pendant la navigation ne réapparaît pas", async () => {
    const source = setup();
    source.write("Réponse");
    beginLanguageChange("en");
    await act(async () => {
        fireEvent.click(source.send);
    });
    source.unmount();
    setup({ locale: "en" });
    expect(screen.getByRole("textbox")).toHaveProperty("value", "");
    await act(() => vi.advanceTimersByTimeAsync(1200));
    expect(sendMessage).toHaveBeenCalledTimes(1);
});
