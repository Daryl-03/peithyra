import { z } from "zod";

export const reasons = {
    question: "Poser une question",
    bug: "Signaler un bug",
    idea: "Proposer une idée",
    other: "Autre",
} as const;

export const contactSchema = z.object({
    reason: z.enum(["question", "bug", "idea", "other"], "Choisis un motif."),
    email: z
        .string()
        .trim()
        .pipe(
            z
                .email("Indique une adresse e-mail valide.")
                .max(254, "Cette adresse e-mail est trop longue."),
        ),
    message: z
        .string()
        .trim()
        .min(1, "Écris ton message avant de l’envoyer.")
        .max(4000, "Ton message doit faire 4 000 caractères au maximum."),
    website: z.string().max(0),
});

export type ContactInput = z.infer<typeof contactSchema>;
