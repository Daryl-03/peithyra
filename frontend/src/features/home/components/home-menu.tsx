"use client";

import { Menu } from "lucide-react";
import type { ReactElement } from "react";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { emitHomeCommand } from "../model/home-commands";
import { HowItWorks } from "./how-it-works";

/**
 * Menu mobile : le hamburger conserve l'en-tête et ouvre les mêmes entrées
 * que la navigation bureau (explication, session). Les liens de session
 * sont créés côté serveur puis passés en élément.
 */
export function HomeMenu({ links }: { links: ReactElement }) {
    return (
        <Dialog>
            <DialogTrigger
                render={
                    <button
                        type="button"
                        aria-label="Ouvrir le menu"
                        className="grid h-11 w-11 place-items-center rounded-xl text-ph-ink hover:text-ph-ink-soft focus-visible:outline-2 focus-visible:outline-ph-for md:hidden"
                    >
                        <Menu
                            aria-hidden="true"
                            className="h-[22px] w-[22px]"
                        />
                    </button>
                }
            />
            <DialogContent className="ph-type">
                <DialogTitle className="sr-only">Menu</DialogTitle>
                <div className="flex flex-col gap-4">
                    <HowItWorks
                        trigger={
                            <button
                                type="button"
                                className="w-full rounded-md text-left text-[16px] font-medium leading-[22px] text-ph-ink hover:text-ph-ink-soft focus-visible:outline-2 focus-visible:outline-ph-for"
                            >
                                Comment ça marche ?
                            </button>
                        }
                    />
                    {/* Règle 19 : sur téléphone l'ouverture de la recherche
                        passe par le menu ; la feuille de liste s'ouvre avec
                        le champ déjà ciblé. */}
                    <DialogClose
                        render={
                            <button
                                type="button"
                                onClick={() => emitHomeCommand("open-search")}
                                className="w-full rounded-md text-left text-[16px] font-medium leading-[22px] text-ph-ink hover:text-ph-ink-soft focus-visible:outline-2 focus-visible:outline-ph-for"
                            >
                                Rechercher dans les débats
                            </button>
                        }
                    />
                    {links}
                </div>
            </DialogContent>
        </Dialog>
    );
}
