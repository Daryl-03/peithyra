import { describe, expect, test } from "vitest";
import {
    formatClock,
    formatClockLabel,
    progressPercent,
    remainingSeconds,
} from "./time";

describe("remainingSeconds", () => {
    test("is null without a deadline, with an invalid deadline or a non-positive duration", () => {
        const now = Date.parse("2026-01-01T12:00:00.000Z");
        expect(remainingSeconds(null, 120, now)).toBeNull();
        expect(remainingSeconds("pas-une-date", 120, now)).toBeNull();
        expect(remainingSeconds("2026-01-01T12:01:00.000Z", 0, now)).toBeNull();
        expect(
            remainingSeconds("2026-01-01T12:01:00.000Z", -10, now),
        ).toBeNull();
    });

    test("rounds a fraction of a second up", () => {
        const deadline = Date.parse("2026-01-01T12:00:00.000Z");
        const remaining = remainingSeconds(
            "2026-01-01T12:00:00.000Z",
            120,
            deadline - 65_500,
        );
        expect(remaining).toBe(66);
    });

    test("clamps to the turn duration", () => {
        const deadlineIso = "2026-01-01T12:05:00.000Z";
        const now = Date.parse("2026-01-01T12:00:00.000Z");
        expect(remainingSeconds(deadlineIso, 120, now)).toBe(120);
    });

    test("clamps to zero once the deadline has passed", () => {
        const deadlineIso = "2026-01-01T11:59:00.000Z";
        const now = Date.parse("2026-01-01T12:00:00.000Z");
        expect(remainingSeconds(deadlineIso, 120, now)).toBe(0);
    });
});

describe("formatClock", () => {
    test("formats mm:ss with zero padding", () => {
        expect(formatClock(0)).toBe("00:00");
        expect(formatClock(65)).toBe("01:05");
        expect(formatClock(599)).toBe("09:59");
    });

    test("expresses an hour in minutes", () => {
        expect(formatClock(3600)).toBe("60:00");
    });

    test("floors negatives at zero and drops fractions", () => {
        expect(formatClock(-30)).toBe("00:00");
        expect(formatClock(59.9)).toBe("00:59");
    });
});

describe("progressPercent", () => {
    test("is null without remaining time or without duration", () => {
        expect(progressPercent(null, 60)).toBeNull();
        expect(progressPercent(30, 0)).toBeNull();
        expect(progressPercent(30, -10)).toBeNull();
    });

    test("returns the proportion of the turn remaining", () => {
        expect(progressPercent(30, 60)).toBe(0.5);
        expect(progressPercent(0, 60)).toBe(0);
    });

    test("returns more than one when the remaining time exceeds the duration", () => {
        expect(progressPercent(120, 60)).toBe(2);
    });
});

describe("formatClockLabel", () => {
    test("formats the local time in the requested zone", () => {
        const iso = "2026-01-15T10:30:00.000Z";
        expect(formatClockLabel(iso, "Europe/Paris")).toBe("11:30");
        expect(formatClockLabel(iso, "UTC")).toBe("10:30");
    });

    test("returns an empty label for an invalid string", () => {
        expect(formatClockLabel("pas-une-date", "UTC")).toBe("");
    });
});
