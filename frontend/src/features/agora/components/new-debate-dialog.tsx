"use client";

import { MoveRight } from "lucide-react";
import { type ReactElement, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { consumeCreationIntent } from "../model/debate-creation-intent";
import { NewDebateForm } from "./new-debate-form";

export function NewDebateDialog({
    trigger,
}: {
    /**
     * Déclencheur optionnel (en-tête de l’Agora : appel à l'action sombre).
     * Sans valeur, le déclencheur historique est conservé tel quel.
     */
    trigger?: ReactElement;
}) {
    const [open, setOpen] = useState(false);
    const [topic, setTopic] = useState("");

    useEffect(() => {
        const intent = consumeCreationIntent();
        if (!intent) return;
        setTopic(intent.proposition);
        setOpen(true);
    }, []);

    function changeOpen(next: boolean) {
        setOpen(next);
        if (!next) setTopic("");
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
