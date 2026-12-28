"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import Image from "next/image";
import { type ReactNode, useEffect, useState } from "react";
import {
    Dialog,
    DialogClose,
    DialogPortal,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { ThemeToggle } from "./theme-toggle";
import "./mobile-menu.css";

export function MobileMenu({
    children,
    account,
}: {
    children: ReactNode;
    account: ReactNode;
}) {
    const [open, setOpen] = useState(false);
    useEffect(() => {
        if (!open) return;
        const desktop = window.matchMedia("(min-width: 768px)");
        const dismiss = () => setOpen(false);
        desktop.addEventListener("change", dismiss);
        return () => desktop.removeEventListener("change", dismiss);
    }, [open]);
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger
                aria-label="Ouvrir le menu"
                className="mobile-menu-burger"
            >
                <Image
                    className="monochrome-icon"
                    src="/peithyra/icons/menu.svg"
                    alt=""
                    width={22}
                    height={22}
                />
            </DialogTrigger>
            <DialogPortal>
                <BaseDialog.Backdrop className="mobile-menu-drawer-shade" />
                <BaseDialog.Popup className="mobile-menu-drawer">
                    <div className="-my-1 -mr-2.5 flex items-center gap-1">
                        <DialogTitle className="mr-auto">Menu</DialogTitle>
                        <ThemeToggle />
                        <DialogClose
                            aria-label="Fermer le menu"
                            className="grid size-11 place-items-center"
                        >
                            <X aria-hidden="true" size={24} />
                        </DialogClose>
                    </div>
                    <nav
                        aria-label="Navigation mobile"
                        onClickCapture={(event) => {
                            if (
                                event.target instanceof Element &&
                                event.target.closest("a")
                            )
                                setOpen(false);
                        }}
                    >
                        {children}
                    </nav>
                    <div className="mobile-menu-account">{account}</div>
                </BaseDialog.Popup>
            </DialogPortal>
        </Dialog>
    );
}
