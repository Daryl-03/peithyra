import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { DebateSummary } from "@/features/debates/model/debate-summary";
import { freeSide } from "../model/feed";

/**
 * Invitation discrète sous la liste : une seule place libre, celle qui attend
 * depuis le plus longtemps. En démonstration, le lien de fiche reste local.
 */
export function OpenSeat({
    seat,
    preview,
}: {
    seat: DebateSummary | null;
    preview: boolean;
}) {
    if (!seat) return null;
    if (!freeSide(seat)) return null;
    const occupant = seat.participants[0];
    if (!occupant) return null;
    const occupantName = occupant.username;
    const campWord = occupant.side === "FOR" ? "est pour" : "est contre";
    const markClass =
        occupant.side === "FOR"
            ? "h-2 w-2 rounded-full bg-ph-for-strong"
            : "h-2.5 w-2.5 rounded-[3px] bg-ph-against-strong";

    return (
        <div
            data-ui="invite"
            className="mt-[30px] border-t border-ph-line-soft pb-4 pt-[24px]"
        >
            <div className="flex items-center gap-4">
                <span
                    aria-hidden="true"
                    data-scene="chercher"
                    className="peithyra-scene"
                    style={{ "--largeur": "116px" } as React.CSSProperties}
                />
                <div className="min-w-0">
                    <h3 className="ph-display text-[23px] font-bold leading-[26px] tracking-[-0.039em]">
                        Un avis contraire ?
                    </h3>
                    <p className="mt-[8px] flex min-w-0 items-center gap-2 text-[15px] font-medium leading-[21px] text-ph-ink-soft [overflow-wrap:anywhere]">
                        <span aria-hidden="true" className={markClass} />
                        {occupantName} {campWord}
                    </p>
                </div>
            </div>
            <p className="ph-display mt-[14px] text-[18px] font-bold leading-[24px] tracking-[-0.039em]">
                {seat.proposition}
            </p>
            {preview ? (
                <button
                    type="button"
                    aria-disabled="true"
                    title="Aperçu local : la fiche réelle ouvre hors démonstration"
                    className="mt-[16px] inline-flex items-center gap-1.5 text-[15px] font-semibold leading-[21px] text-ph-for"
                >
                    Voir la proposition
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </button>
            ) : (
                <Link
                    href={`/debates/${seat.id}`}
                    className="mt-[16px] inline-flex items-center gap-1.5 text-[15px] font-semibold leading-[21px] text-ph-for"
                >
                    Voir la proposition
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
            )}
        </div>
    );
}
