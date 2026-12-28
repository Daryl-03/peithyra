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
import { AppearanceSelect } from "./appearance-select";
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
                    src="/peithyra/icons/menu.svg"
                    alt=""
                    width={22}
                    height={22}
                />
            </DialogTrigger>
            <DialogPortal>
                <BaseDialog.Backdrop className="mobile-menu-drawer-shade" />
                <BaseDialog.Popup className="mobile-menu-drawer">
                    <DialogTitle>Menu</DialogTitle>
                    <DialogClose
                        aria-label="Fermer le menu"
                        className="mobile-menu-close"
                    >
                        <X aria-hidden="true" size={24} />
                    </DialogClose>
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
                    <AppearanceSelect />
                    <div className="mobile-menu-account">{account}</div>
                </BaseDialog.Popup>
            </DialogPortal>
        </Dialog>
    );
}
