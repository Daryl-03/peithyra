import { useTranslations } from "next-intl";
import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useLanguageDraft } from "@/i18n/language-draft";
import { cn } from "@/lib/utils";
import { endTurn, sendMessage } from "../../actions/live-debate";
import type { ActiveTurn } from "../../model/active-turn";

type Props = {
    debateId: string;
    turn: ActiveTurn;
    deadline: number;
    offset: number;
    expired: boolean;
    onSent: () => void;
    onHandover: () => void;
};

export function MessageComposer({
    debateId,
    turn,
    deadline,
    offset,
    expired,
    onSent,
    onHandover,
}: Props) {
    const t = useTranslations();

    const [draft, setDraft] = useState("");
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const busy = useRef(false);
    const attempted = useRef(false);
    const input = useRef<HTMLTextAreaElement>(null);
    const content = draft.trim();
    const isFor = turn.interventionNumber % 2 === 1;

    useLanguageDraft(
        `message:${debateId}:${turn.turnNumber}:${turn.interventionNumber}`,
        () => (busy.current ? null : { draft, attempted: attempted.current }),
        (saved) => {
            if (!saved || expired || Date.now() + offset >= deadline) return;
            setDraft(saved.draft);
            // A failed manual send may have reached the server. Never retry
            // it automatically just because the composer was remounted.
            attempted.current = saved.attempted;
            if (saved.attempted) setError(t("chat.uncertainSend"));
        },
    );

    async function send(automatic = false) {
        const now = Date.now() + offset;
        if (!content || busy.current || (automatic && attempted.current))
            return;
        attempted.current = true;
        // Never retry a draft in a later slot. The server accepts the last
        // message only in the first 500ms after the deadline.
        if (automatic ? now >= deadline + 500 : now >= deadline) {
            if (automatic) toast.error(t("chat.missed"));
            return;
        }
        busy.current = true;
        setPending(true);
        setError("");
        try {
            const result = await sendMessage({ debateId, content });
            if (!result?.data?.success) throw new Error();
            setDraft("");
            onSent();
        } catch {
            if (automatic || Date.now() + offset >= deadline)
                toast.error(t("chat.uncertainDraft"));
            else setError(t("chat.uncertainSend"));
        } finally {
            busy.current = false;
            setPending(false);
            if (!automatic) input.current?.focus();
        }
    }

    const submitDraft = useEffectEvent(() => void send(true));
    useLayoutEffect(() => {
        const timer = window.setTimeout(
            () => submitDraft(),
            Math.max(0, deadline - offset - Date.now()),
        );
        return () => window.clearTimeout(timer);
    }, [deadline, offset]);

    async function pass() {
        if (busy.current || content || Date.now() + offset >= deadline) return;
        busy.current = true;
        setPending(true);
        setError("");
        try {
            const { turnNumber, interventionNumber } = turn;
            const result = await endTurn({
                debateId,
                turnNumber,
                interventionNumber,
            });
            if (!result?.data?.success) throw new Error();
            onHandover();
        } catch {
            setError(t("chat.passError"));
        } finally {
            setPending(false);
            busy.current = false;
        }
    }

    return (
        <form
            className="mt-4 w-full lg:mt-4.75"
            onSubmit={(e) => {
                e.preventDefault();
                void send();
            }}
        >
            <div className="flex items-center justify-between gap-2">
                <label
                    htmlFor="debate-message"
                    className={cn(
                        "flex items-center gap-2 text-[15px] leading-5.25 font-bold",
                        isFor
                            ? "text-camp-for-foreground"
                            : "text-camp-against-foreground",
                    )}
                >
                    <span
                        aria-hidden
                        className={cn(
                            "size-2.25 shrink-0",
                            isFor
                                ? "rounded-full bg-camp-for-strong"
                                : "rounded-xs bg-camp-against-strong",
                        )}
                    />
                    {expired ? t("chat.timeout") : t("chat.yourTurn")}
                </label>
                <button
                    type="button"
                    className="-my-2 py-2 text-sm font-semibold text-muted-foreground enabled:hover:text-foreground disabled:opacity-55"
                    disabled={pending || !!content || expired}
                    onClick={pass}
                >
                    {t("chat.pass")}
                </button>
            </div>
            <div className="mt-2.5 rounded-2xl border px-4 py-3.5 focus-within:border-muted-foreground">
                <textarea
                    id="debate-message"
                    ref={input}
                    rows={2}
                    placeholder={t("chat.placeholder")}
                    value={draft}
                    maxLength={500}
                    aria-describedby="draft-hint"
                    readOnly={pending || expired}
                    onChange={(e) => {
                        attempted.current = false;
                        setError("");
                        setDraft(e.target.value);
                    }}
                    onKeyDown={(e) => {
                        if (
                            e.key === "Enter" &&
                            !e.shiftKey &&
                            !e.nativeEvent.isComposing &&
                            window.matchMedia("(pointer: fine)").matches
                        ) {
                            e.preventDefault();
                            void send();
                        }
                    }}
                    className="block h-15.75 w-full resize-none bg-transparent text-base leading-5.25 outline-none placeholder:text-muted-foreground lg:h-11.5 lg:leading-5.75"
                />
                <div className="mt-2.5 flex items-center justify-between gap-2">
                    <p
                        id="draft-hint"
                        className="text-[13px] leading-4.5 text-muted-foreground lg:text-sm"
                    >
                        {content ? (
                            <>
                                {error ? t("chat.draft") : t("chat.auto")}{" "}
                                <span className="whitespace-nowrap">
                                    · {draft.length}/500
                                </span>
                            </>
                        ) : (
                            t("chat.draft")
                        )}
                    </p>
                    <Button
                        type="submit"
                        disabled={!content || pending || expired}
                        className="h-10.5 rounded-xl px-3 text-sm font-semibold shadow-none lg:h-11.5 lg:px-4.5 lg:text-[15px]"
                    >
                        {t("chat.send")}
                    </Button>
                </div>
            </div>
            {error && (
                <p role="alert" className="mt-2 text-sm text-destructive">
                    {error}
                </p>
            )}
        </form>
    );
}
