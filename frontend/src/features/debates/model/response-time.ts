import type { Translator } from "@/i18n/translator";

export function responseTimeLabel(seconds: number, t: Translator) {
    return t("debate.time", {
        minutes: Math.floor(seconds / 60),
        seconds: seconds % 60,
    });
}
