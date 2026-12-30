import { describe, expect, test } from "vitest";
import messages from "@/i18n/messages/fr.json";
import { EMPTY_OPINION, OPINION_CHOICES } from "./opinions";

describe("OPINION_CHOICES", () => {
    test("lists the three choices in order with their exact labels", () => {
        expect(
            OPINION_CHOICES.map((id) => ({ id, label: messages.side[id] })),
        ).toEqual([
            { id: "FOR", label: "Pour" },
            { id: "UNDECIDED", label: "J'hésite" },
            { id: "AGAINST", label: "Contre" },
        ]);
    });
});

describe("EMPTY_OPINION", () => {
    test("has a null initial and final choice", () => {
        expect(EMPTY_OPINION).toEqual({ initial: null, final: null });
    });
});

describe("French opinion reminders", () => {
    test("recalls the arrival opinion with exact labels", () => {
        expect(messages.recall.FOR).toBe(
            "À ton arrivée, tu étais pour la proposition.",
        );
        expect(messages.recall.UNDECIDED).toBe(
            "À ton arrivée, tu hésitais encore.",
        );
        expect(messages.recall.AGAINST).toBe(
            "À ton arrivée, tu étais contre la proposition.",
        );
    });
});
