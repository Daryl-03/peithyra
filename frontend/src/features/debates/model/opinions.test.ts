import { describe, expect, test } from "vitest";
import { EMPTY_OPINION, OPINION_CHOICES, recallLabel } from "./opinions";

describe("OPINION_CHOICES", () => {
    test("lists the three choices in order with their exact labels", () => {
        expect(OPINION_CHOICES).toEqual([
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

describe("recallLabel", () => {
    test("recalls the arrival opinion with exact labels", () => {
        expect(recallLabel("FOR")).toBe(
            "À ton arrivée, tu étais pour la proposition.",
        );
        expect(recallLabel("UNDECIDED")).toBe(
            "À ton arrivée, tu hésitais encore.",
        );
        expect(recallLabel("AGAINST")).toBe(
            "À ton arrivée, tu étais contre la proposition.",
        );
    });
});
