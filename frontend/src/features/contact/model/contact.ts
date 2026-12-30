import { z } from "zod";
import type { Translator } from "@/i18n/translator";

export const reasons = ["question", "bug", "idea", "other"] as const;

export const getContactSchema = (t: Translator) =>
    z.object({
        reason: z.enum(reasons, t("validation.reason")),
        email: z
            .string()
            .trim()
            .pipe(
                z
                    .email(t("validation.email"))
                    .max(254, t("validation.longEmail")),
            ),
        message: z
            .string()
            .trim()
            .min(1, t("validation.message"))
            .max(4000, t("validation.longMessage")),
        website: z.string().max(0),
    });

export type ContactInput = z.infer<ReturnType<typeof getContactSchema>>;
