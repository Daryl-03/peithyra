import { z } from "zod";
import { creationModes } from "@/features/agora/model/creation";

export const onboardingFormSchema = z.object({
    create: z.enum(creationModes).optional(),
    username: z
        .string()
        .trim()
        .min(5, "Votre pseudo doit contenir au moins 5 caractères.")
        .max(50, "Votre pseudo doit contenir au maximum 50 caractères."),
});
