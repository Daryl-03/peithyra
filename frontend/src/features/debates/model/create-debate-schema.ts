import z from "zod";
import type { Translator } from "@/i18n/translator";
import { DebateSide } from "./debate-side";

export const getCreateDebateFormSchema = (t: Translator) =>
    z.object({
        proposition: z
            .string()
            .trim()
            .min(15, t("validation.shortTopic"))
            .max(100, t("validation.longTopic")),
        description: z
            .string()
            .trim()
            .min(50, t("validation.shortContext"))
            .max(400, t("validation.longContext")),
        side: z.enum(DebateSide, t("validation.side")),
        numberOfTurns: z
            .number()
            .int()
            .min(1, t("validation.minRounds"))
            .max(10, t("validation.maxRounds")),
        turnTimeLimitSeconds: z
            .number(t("validation.duration"))
            .int(t("validation.integer"))
            .min(60, t("validation.minTime"))
            .max(600, t("validation.maxTime")),
    });

export const defaultCreateDebateValues = {
    proposition: "",
    description: "",
    side: DebateSide.For,
    numberOfTurns: 3,
    turnTimeLimitSeconds: 180,
};

export type CreateDebateInput = z.infer<
    ReturnType<typeof getCreateDebateFormSchema>
>;
