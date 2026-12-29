import { Popover } from "@base-ui/react/popover";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { setReaction } from "../../actions/live-debate";
import type { Message } from "../../model/conversation";
import { type Reaction, reactions, reactionTypes } from "../../model/reaction";
import { SignInLink } from "../creation/debate-login-link";

export function MessageReactions({
    message,
    authenticated,
    discreet,
    onSelected,
    against,
}: {
    message: Message;
    authenticated: boolean;
    discreet: boolean;
    onSelected: (type: Reaction | null) => void;
    against: boolean;
}) {
    const t = useTranslations();

    const { counts, myReaction } = message.reactions;
    const [open, setOpen] = useState(false);
    const [more, setMore] = useState(false);
    const [pending, setPending] = useState(false);
    const used = reactionTypes
        .filter((t) => counts[t])
        .sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0));
    const total = used.reduce((n, t) => n + (counts[t] ?? 0), 0);
    const primary = myReaction ?? used[0];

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
            toast.error(t("chat.reactionError"));
        } finally {
            setPending(false);
        }
    }

    return (
        <Popover.Root
            open={open}
            onOpenChange={(next) => {
                setOpen(next);
                if (next)
                    setMore(
                        reactionTypes
                            .slice(5)
                            .some(
                                (type) => type === myReaction || !!counts[type],
                            ),
                    );
            }}
        >
            <Popover.Trigger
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
                    t("chat.react"),
                    ...used.map(
                        (type) => `${t(`reaction.${type}`)} ${counts[type]}`,
                    ),
                ].join(", ")}
            >
                {primary && total ? (
                    <>
                        <span aria-hidden>{reactions[primary]}</span>
                        {total}
                    </>
                ) : (
                    <Image
                        className="monochrome-icon"
                        src="/peithyra/icons/smile.svg"
                        alt=""
                        width={18}
                        height={18}
                    />
                )}
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Positioner
                    side="top"
                    align={against ? "start" : "end"}
                    positionMethod="fixed"
                    sideOffset={6}
                    collisionPadding={12}
                    className="z-50 data-[anchor-hidden]:invisible"
                >
                    <Popover.Popup
                        aria-label={t("chat.choose")}
                        className="max-w-[calc(100vw-1.5rem)] rounded-3xl border bg-popover px-2 py-1 text-popover-foreground shadow-md outline-none"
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
                                        const emoji = reactions[type];
                                        const label = t(`reaction.${type}`);
                                        return (
                                            <button
                                                type="button"
                                                key={type}
                                                title={label}
                                                aria-label={label}
                                                aria-pressed={
                                                    myReaction === type
                                                }
                                                onClick={() =>
                                                    void choose(type)
                                                }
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
                                        more ? t("chat.less") : t("chat.more")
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
                                {t("chat.login")}
                            </SignInLink>
                        )}
                    </Popover.Popup>
                </Popover.Positioner>
            </Popover.Portal>
        </Popover.Root>
    );
}
