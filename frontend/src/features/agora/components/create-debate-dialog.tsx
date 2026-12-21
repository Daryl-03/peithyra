"use client";

import { type ReactElement, useEffect, useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { consumeCreationIntent } from "../debate-creation-intent";
import { CreateDebateForm } from "./create-debate-form";

export function CreateDebateDialog({ trigger }: { trigger: ReactElement }) {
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
            <DialogTrigger render={trigger} />
            <DialogContent className="max-h-[92dvh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Lancer un débat</DialogTitle>
                </DialogHeader>
                <CreateDebateForm
                    initialProposition={topic}
                    onSuccess={() => changeOpen(false)}
                />
            </DialogContent>
        </Dialog>
    );
}
