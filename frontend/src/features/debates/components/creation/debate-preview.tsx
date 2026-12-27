import Image from "next/image";
import { type Control, useWatch } from "react-hook-form";
import { cn } from "@/lib/utils";
import {
    type CreateDebateInput,
    createDebateFormSchema,
} from "../../model/create-debate-schema";
import { DebateSide, sideLabels } from "../../model/debate-side";
import { responseTimeLabel } from "../../model/response-time";

export function DebatePreview({
    control,
    username,
}: {
    control: Control<CreateDebateInput>;
    username: string;
}) {
    const [proposition, side, seconds] = useWatch({
        control,
        name: ["proposition", "side", "turnTimeLimitSeconds"],
    });
    const validTime =
        createDebateFormSchema.shape.turnTimeLimitSeconds.safeParse(
            seconds,
        ).success;

    return (
        <aside
            aria-label="Aperçu de la proposition"
            className="hidden min-w-0 flex-col items-center gap-6.5 rounded-[22px] border bg-card px-8 py-9.5 text-center lg:flex"
        >
            <Image
                unoptimized
                loading="eager"
                src="/peithyra/replique.webp"
                width={246}
                height={138}
                className="h-34.5 w-61.5 object-contain"
                alt=""
            />
            <h2
                className={cn(
                    "max-w-85 font-heading text-[27px] leading-7.75 font-bold tracking-[-0.039em] text-balance wrap-anywhere",
                    !proposition.trim() && "text-muted-foreground",
                )}
            >
                {proposition.trim() || "Ta proposition apparaîtra ici."}
            </h2>
            <div className="flex w-full flex-wrap justify-center gap-x-6.25 gap-y-2 text-[15px] leading-5.25 font-semibold">
                {[DebateSide.For, DebateSide.Against].map((camp) => (
                    <span
                        key={camp}
                        className={cn(
                            "inline-flex min-w-0 items-center gap-1.75 wrap-anywhere",
                            camp === DebateSide.For
                                ? "text-camp-for-foreground"
                                : "text-camp-against-foreground",
                        )}
                    >
                        <span
                            aria-hidden="true"
                            className={cn(
                                "size-2.25 shrink-0",
                                camp === DebateSide.For
                                    ? "rounded-full bg-camp-for-strong"
                                    : "rounded-[2px] bg-camp-against-strong",
                            )}
                        />
                        {side === camp
                            ? `${username} · ${sideLabels[camp]}`
                            : "Place libre"}
                    </span>
                ))}
            </div>
            <hr className="w-full max-w-85 border-muted" />
            <p className="max-w-82.5 text-base leading-6 text-balance text-muted-foreground">
                Le débat commencera quand vous serez tous les deux prêts.
                {validTime &&
                    ` Chacun aura ${responseTimeLabel(seconds)} pour répondre à chaque tour.`}
            </p>
        </aside>
    );
}
