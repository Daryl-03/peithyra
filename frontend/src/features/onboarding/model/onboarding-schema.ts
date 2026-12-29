import { z } from "zod";
import type { Translator } from "@/i18n/translator";

export const getOnboardingFormSchema = (t: Translator) =>
    z.object({
        username: z
            .string()
            .trim()
            .min(5, t("validation.shortName"))
            .max(50, t("validation.longName")),
    });
