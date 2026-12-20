"use client";

import type { ReactNode } from "react";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { DialogClose } from "@/components/ui/dialog";
import { emitAgoraCommand } from "../model/agora-commands";

export function AgoraMenu({ account }: { account: ReactNode }) {
    return (
        <MobileMenu account={account}>
            <DialogClose onClick={() => emitAgoraCommand("open-search")}>
                Rechercher dans les débats
            </DialogClose>
        </MobileMenu>
    );
}
