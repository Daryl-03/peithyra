import Image from "next/image";
import {
    type ReactNode,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { setReaction } from "../../actions/live-debate";
import {
    type Message,
    type Reaction,
    reactions,
    reactionTypes,
} from "../../model/conversation";
import { SignInLink } from "../creation/debate-login-link";

export function MessageReactions({
    children,
    message,
    authenticated,
    discreet,
    onSelected,
    against,
}: {
    children: ReactNode;
    message: Message;
    authenticated: boolean;
    discreet: boolean;
    onSelected: (type: Reaction | null) => void;
    against: boolean;
}) {
    const { counts, myReaction } = message.reactions;
    const [open, setOpen] = useState(false);
    const [more, setMore] = useState(false);
    const [pending, setPending] = useState(false);
    const picker = useRef<HTMLFieldSetElement>(null);
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const used = reactionTypes
        .filter((t) => counts[t])
        .sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0));
    const total = used.reduce((n, t) => n + (counts[t] ?? 0), 0);
    const primary = myReaction ?? used[0];

    useLayoutEffect(() => {
        if (open)
            picker.current?.scrollIntoView?.({
                block: more ? "center" : "nearest",
            });
    }, [open, more]);
    useEffect(() => {
        if (!open) return;
        function close(e: Event) {
            if (!root.current?.contains(e.target as Node)) setOpen(false);
        }
        function handleEscape(e: KeyboardEvent) {
            if (e.key === "Escape") {
                setOpen(false);
                trigger.current?.focus();
            }
        }
        document.addEventListener("pointerdown", close);
        document.addEventListener("focusin", close);
        document.addEventListener("keydown", handleEscape);
        return () => {
            document.removeEventListener("pointerdown", close);
            document.removeEventListener("focusin", close);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [open]);

    async function choose(next: Reaction) {
        if (pending) return;
        const type = next === myReaction ? null : next;
        setPending(true);
        setOpen(false);
        try {
            const result = await setReaction({
                debateId: message.debateId,
                messageId: message.id,
                type,
            });
            if (!result?.data?.success) throw new Error();
            onSelected(type);
        } catch {
            toast.error("Ta réaction n’a pas pu être enregistrée.");
        } finally {
            setPending(false);
        }
    }

    return (
        <div ref={root} className="group flex w-full flex-col items-center">
            <div
                className={cn(
                    "flex w-full items-end gap-1.75",
                    against && "justify-end",
                )}
            >
                {children}
                <button
                    ref={trigger}
                    type="button"
                    disabled={pending}
                    className={cn(
                        "flex min-h-7.5 min-w-8 items-center justify-center gap-1.5 rounded-full text-sm font-medium hover:bg-muted",
                        "shrink-0",
                        against && "order-first",
                        discreet &&
                            !total &&
                            !open &&
                            "pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:focus-visible:opacity-100",
                        total > 0 && "border px-2",
                        myReaction && "border-accent-foreground bg-accent",
                    )}
                    aria-label={[
                        "Réagir au message",
                        ...used.map((t) => `${reactions[t][1]} ${counts[t]}`),
                    ].join(", ")}
                    aria-expanded={open}
                    onClick={() => {
                        setOpen(!open);
                        setMore(
                            (!!myReaction &&
                                reactionTypes.indexOf(myReaction) >= 5) ||
                                used.some((t) => reactionTypes.indexOf(t) >= 5),
                        );
                    }}
                >
                    {primary && total ? (
                        <>
                            <span aria-hidden>{reactions[primary][0]}</span>
                            {total}
                        </>
                    ) : (
                        <Image
                            src="/peithyra/icons/smile.svg"
                            alt=""
                            width={18}
                            height={18}
                        />
                    )}
                </button>
            </div>
            {open && (
                <fieldset
                    ref={picker}
                    aria-label="Choisir une réaction"
                    className="mt-1.5 rounded-3xl border bg-card px-2 py-1"
                >
                    {authenticated ? (
                        <div
                            className={cn(
                                "grid items-center",
                                more ? "grid-cols-5" : "grid-cols-6",
                            )}
                        >
                            {reactionTypes
                                .slice(0, more ? 10 : 5)
                                .map((type) => {
                                    const [emoji, label] = reactions[type];
                                    return (
                                        <button
                                            type="button"
                                            key={type}
                                            title={label}
                                            aria-label={label}
                                            aria-pressed={myReaction === type}
                                            onClick={() => void choose(type)}
                                            className="flex min-h-9 w-9 flex-col items-center justify-center rounded-full text-lg hover:bg-muted aria-pressed:bg-accent"
                                        >
                                            <span aria-hidden>{emoji}</span>
                                            {!!counts[type] && (
                                                <span className="text-xs">
                                                    {counts[type]}
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            <button
                                type="button"
                                aria-expanded={more}
                                aria-label={
                                    more
                                        ? "Moins de réactions"
                                        : "Plus de réactions"
                                }
                                onClick={() => setMore(!more)}
                                className={cn(
                                    "rounded-full font-semibold hover:bg-muted",
                                    more ? "col-span-5 h-6" : "size-9",
                                )}
                            >
                                {more ? "−" : "…"}
                            </button>
                        </div>
                    ) : (
                        <SignInLink className="block px-2 py-2 text-sm font-semibold text-accent-foreground">
                            Se connecter pour réagir
                        </SignInLink>
                    )}
                </fieldset>
            )}
        </div>
    );
}
