"use client";

import { MoveRight } from "lucide-react";
import { type ReactElement, useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { type CreationMode, SUGGESTED_TOPIC } from "../model/creation";
import { NewDebateForm } from "./new-debate-form";

export function NewDebateDialog({
    trigger,
    create,
}: {
    create?: CreationMode;
    /**
     * Déclencheur optionnel (en-tête de l’Agora : appel à l'action sombre).
     * Sans valeur, le déclencheur historique est conservé tel quel.
     */
    trigger?: ReactElement;
}) {
    const [open, setOpen] = useState(!!create);
    const [topic, setTopic] = useState(
        create === "musees" ? SUGGESTED_TOPIC : "",
    );
    function changeOpen(next: boolean) {
        setOpen(next);
        if (!next && create) {
            setTopic("");
            const url = new URL(window.location.href);
            url.searchParams.delete("create");
            window.history.replaceState(null, "", url);
        }
    }

    return (
        <Dialog open={open} onOpenChange={changeOpen}>
            <DialogTrigger
                render={
                    trigger ?? (
                        <Button variant="default" size="lg">
                            Lancer une proposition
                            <MoveRight />
                        </Button>
                    )
                }
            />
            <DialogContent className="max-h-[92dvh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Lancer un débat</DialogTitle>
                </DialogHeader>
                <NewDebateForm
                    initialProposition={topic}
                    onSuccess={() => changeOpen(false)}
                />
            </DialogContent>
        </Dialog>
    );
}
