import z from "zod";
import { DebateSide } from "./debate-side";

export const createDebateFormSchema = z.object({
    proposition: z
        .string()
        .trim()
        .min(15, "La proposition doit contenir au moins 15 caractères.")
        .max(100, "La proposition doit contenir au maximum 100 caractères."),
    description: z
        .string()
        .trim()
        .min(50, "Le contexte doit contenir au moins 50 caractères.")
        .max(400, "Le contexte doit contenir au maximum 400 caractères."),
    side: z.enum(DebateSide, "Vous devez choisir un camp."),
    numberOfTurns: z
        .number()
        .int()
        .min(1, "Le nombre de tours doit être au moins 1.")
        .max(10, "Le nombre de tours doit être au maximum 10."),
    turnTimeLimitSeconds: z
        .number("Indique une durée en secondes.")
        .int("Indique un nombre entier de secondes.")
        .min(60, "Le temps par réponse doit être au moins 60 secondes.")
        .max(600, "Le temps par réponse doit être au maximum 600 secondes."),
});

export const defaultCreateDebateValues = {
    proposition: "",
    description: "",
    side: DebateSide.For,
    numberOfTurns: 3,
    turnTimeLimitSeconds: 180,
};

export type CreateDebateInput = z.infer<typeof createDebateFormSchema>;
