"use client";

import type { ReactElement } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";

const LINK_TRIGGER =
    "rounded-md text-[15px] font-medium leading-[21px] text-ph-ink hover:text-ph-ink-soft focus-visible:outline-2 focus-visible:outline-ph-for";

/**
 * « Comment ça marche ? » : trois phrases sur l'écrit, l'alternance et le
 * rôle du public. Le déclencheur est remplaçable (en-tête, menu mobile).
 */
export function HowItWorks({ trigger }: { trigger?: ReactElement }) {
    return (
        <Dialog>
            <DialogTrigger
                render={
                    trigger ?? (
                        <button type="button" className={LINK_TRIGGER}>
                            Comment ça marche ?
                        </button>
                    )
                }
            />
            <DialogContent className="ph-type">
                <DialogHeader>
                    <DialogTitle className="ph-display text-[23px] font-bold leading-[26px] tracking-[-0.039em]">
                        Comment ça marche ?
                    </DialogTitle>
                </DialogHeader>
                <div className="flex flex-col gap-3 text-[15px] leading-[22px] text-ph-ink-soft">
                    <p>
                        Les débats de Peithyra s'écrivent : chaque camp rédige
                        ses arguments par messages.
                    </p>
                    <p>
                        Les tours s'enchaînent à deux, chacun disposant de son
                        temps de réponse.
                    </p>
                    <p>
                        Vous pouvez lire les échanges et vous faire votre propre
                        opinion, sans prendre part au débat.
                    </p>
                </div>
            </DialogContent>
        </Dialog>
    );
}
