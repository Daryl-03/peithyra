import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { beginLanguageChange } from "@/i18n/language-draft";
import { render } from "@/test/render";
import { CreateDebateForm } from "./create-debate-form";
import {
    clearCreationIntent,
    readCreationIntent,
    saveCreationIntent,
} from "./debate-creation-intent";

const publish = vi.hoisted(() => vi.fn());
vi.mock("../../actions/create-debate", () => ({ createDebate: publish }));

const proposition = "Les musées devraient être gratuits.";
const description =
    "Les billets d’entrée financent une partie des collections. Comment les remplacer ?";
const submit = () =>
    fireEvent.click(
        screen.getByRole("button", { name: "Publier la proposition" }),
    );

afterEach(() => {
    cleanup();
    publish.mockReset();
    clearCreationIntent();
});

test("une suggestion est reprise une seule fois, même en mode strict", () => {
    saveCreationIntent({ proposition });
    render(
        <StrictMode>
            <CreateDebateForm username="Emma" />
        </StrictMode>,
    );
    expect(screen.getByLabelText("Proposition")).toHaveProperty(
        "value",
        proposition,
    );
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(
        proposition,
    );
    expect(readCreationIntent()).toBeNull();
    expect(publish).not.toHaveBeenCalled();
});

test("l’aperçu, le résumé mobile et la publication suivent le même camp", async () => {
    publish.mockResolvedValueOnce({ data: { id: "debate" } });
    render(<CreateDebateForm username="Emma" />);
    expect(screen.getByText("Emma · Pour")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Proposition"), {
        target: { value: proposition },
    });
    fireEvent.change(screen.getByLabelText("Contexte"), {
        target: { value: description },
    });
    fireEvent.click(screen.getByRole("radio", { name: "Contre" }));
    expect(screen.getByText("Emma · Contre")).toBeTruthy();
    expect(screen.getByText(/La place « Pour » sera ouverte/)).toBeTruthy();
    submit();
    await waitFor(() => expect(publish).toHaveBeenCalledTimes(1));
    expect(publish.mock.calls[0][0]).toEqual({
        proposition,
        description,
        side: "AGAINST",
        numberOfTurns: 3,
        turnTimeLimitSeconds: 180,
    });
});

test("les erreurs de saisie empêchent la publication et les erreurs serveur conservent le texte", async () => {
    render(<CreateDebateForm username="Emma" />);
    submit();
    expect(await screen.findByText(/au moins 15 caractères/)).toBeTruthy();
    expect(screen.getByText(/au moins 50 caractères/)).toBeTruthy();
    expect(publish).not.toHaveBeenCalled();
    publish.mockResolvedValueOnce({
        serverError: "Le service est indisponible.",
    });
    fireEvent.change(screen.getByLabelText("Proposition"), {
        target: { value: proposition },
    });
    fireEvent.change(screen.getByLabelText("Contexte"), {
        target: { value: description },
    });
    submit();
    expect(
        await screen.findByText("Le service est indisponible."),
    ).toBeTruthy();
    expect(screen.getByLabelText("Contexte")).toHaveProperty(
        "value",
        description,
    );
    expect(
        screen.getByRole("link", { name: "Annuler" }).getAttribute("href"),
    ).toBe("/fr/agora");
});

test("English form validates in English and submits the original French input unchanged", async () => {
    publish.mockResolvedValueOnce({ data: { id: "debate" } });
    render(<CreateDebateForm username="Emma" />, "en");
    const button = screen.getByRole("button", { name: "Publish proposal" });
    fireEvent.click(button);
    expect(await screen.findByText(/at least 15 characters/)).toBeTruthy();
    expect(publish).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Proposition"), {
        target: { value: proposition },
    });
    fireEvent.change(screen.getByLabelText("Context"), {
        target: { value: description },
    });
    fireEvent.click(button);
    await waitFor(() => expect(publish).toHaveBeenCalledTimes(1));
    expect(publish.mock.calls[0][0]).toEqual({
        proposition,
        description,
        side: "FOR",
        numberOfTurns: 3,
        turnTimeLimitSeconds: 180,
    });
});

test("changer de langue conserve la proposition, le contexte et le camp une seule fois", () => {
    const source = render(<CreateDebateForm username="Emma" />);
    fireEvent.change(screen.getByLabelText("Proposition"), {
        target: { value: proposition },
    });
    fireEvent.change(screen.getByLabelText("Contexte"), {
        target: { value: description },
    });
    fireEvent.click(screen.getByRole("radio", { name: "Contre" }));
    beginLanguageChange("en");
    source.unmount();

    const target = render(
        <StrictMode>
            <CreateDebateForm username="Emma" />
        </StrictMode>,
        "en",
    );
    expect(screen.getByLabelText("Proposition")).toHaveProperty(
        "value",
        proposition,
    );
    expect(screen.getByLabelText("Context")).toHaveProperty(
        "value",
        description,
    );
    expect(screen.getByRole("radio", { name: "Against" })).toHaveProperty(
        "checked",
        true,
    );
    expect(publish).not.toHaveBeenCalled();
    target.unmount();

    render(<CreateDebateForm username="Emma" />, "en");
    expect(screen.getByLabelText("Proposition")).toHaveProperty("value", "");
});
