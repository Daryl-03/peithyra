import { X } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import type { DebateSide } from "@/features/debates/model/debate-side";
import { cn } from "@/lib/utils";
import type { DebateDetails } from "../../model/debate-details";
import type { DebateSummary } from "../../model/debate-summary";
import { DebateRules } from "../debate-rules";
import styles from "./debate-dialog.module.css";

const CAMP_DOT: Record<DebateSide, string> = {
    FOR: "h-2 w-2 rounded-full bg-camp-for-strong",
    AGAINST: "h-2.5 w-2.5 rounded-[3px] bg-camp-against-strong",
};

export function DebateInfoDialog({
    debate,
    details,
    statusLabel,
}: {
    debate: DebateSummary;
    details: DebateDetails | null;
    statusLabel: string;
}) {
    const t = useTranslations();

    const { status } = debate;
    const contextLabel =
        status === "ONGOING" ? t("viewer.liveInfo") : t("viewer.info");
    return (
        <Dialog>
            <DialogTrigger
                type="button"
                aria-label={contextLabel}
                className="grid h-6 w-6 place-items-center rounded-lg text-foreground hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
                <Image
                    className="monochrome-icon"
                    src="/peithyra/icons/context.svg"
                    width={19}
                    height={19}
                    alt=""
                />
            </DialogTrigger>
            <DialogContent
                className={cn(styles.dialog, "gap-4")}
                showCloseButton={false}
            >
                <DialogClose
                    render={
                        <button
                            type="button"
                            aria-label={t("common.close")}
                            className="absolute top-4 right-4 grid h-9 w-9 place-items-center rounded-xl text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                        >
                            <X aria-hidden="true" className="h-4 w-4" />
                        </button>
                    }
                />
                <DialogTitle className="pr-10 text-[20px] font-bold leading-6.5 tracking-[-0.01em]">
                    {contextLabel}
                </DialogTitle>
                <div className="flex flex-col gap-1">
                    <p className="text-[15px] font-semibold leading-5.5 text-foreground">
                        {statusLabel}
                    </p>
                    {details?.description ? (
                        <p className="text-[15px] leading-5.5 text-muted-foreground">
                            {details.description}
                        </p>
                    ) : null}
                </div>
                <div>
                    <h3 className="text-[14px] font-bold leading-5 text-foreground">
                        {t("viewer.sides")}
                    </h3>
                    <ul className="mt-1.5 flex flex-col gap-1">
                        {debate.participants.map((participant) => (
                            <li
                                key={participant.id}
                                className="flex items-center gap-2 text-[15px] leading-5.5 text-foreground"
                            >
                                <span
                                    aria-hidden="true"
                                    className={CAMP_DOT[participant.side]}
                                />
                                {participant.username}
                                <span className="text-muted-foreground">
                                    — {t(`side.${participant.side}`)}
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
                <DebateRules variant="dialog" format={details?.format} />
            </DialogContent>
        </Dialog>
    );
}
