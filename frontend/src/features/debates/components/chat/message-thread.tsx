import { useFormatter, useTranslations } from "next-intl";
import { memo, type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { DebateSession } from "../../hooks/use-debate-session";
import type { Message } from "../../model/conversation";
import type { ParticipantDetails } from "../../model/debate-details";
import { MessageReactions } from "./message-reactions";

const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

export function MessageThread({
    session,
    viewerId,
    composing,
    fillMobileSpace = false,
    children,
}: {
    session: DebateSession;
    viewerId?: string;
    composing: boolean;
    fillMobileSpace?: boolean;
    children?: ReactNode;
}) {
    const t = useTranslations();

    const { debate, history } = session;
    const { messages, loading, error, loadOlder } = history;
    const list = useRef<HTMLDivElement>(null);
    const atBottom = useRef(true);
    const [unread, setUnread] = useState(false);
    const first = messages[0]?.id;
    const last = messages.at(-1)?.id;
    const done = debate.status === "DONE";
    const archive = done && !children;
    const anchor = useRef<{ id: string; top: number } | null>(null);
    useLayoutEffect(() => {
        const el = list.current;
        if (!el || archive || typeof ResizeObserver === "undefined") return;
        const observer = new ResizeObserver(() => {
            if (atBottom.current) el.scrollTop = el.scrollHeight;
        });
        observer.observe(el);
        return () => observer.disconnect();
    }, [archive]);

    useLayoutEffect(() => {
        const el = list.current;
        if (!el || !first || !anchor.current || anchor.current.id === first)
            return;
        const item = el.querySelector(`[data-message="${anchor.current.id}"]`);
        if (item) {
            const delta = item.getBoundingClientRect().top - anchor.current.top;
            if (archive) window.scrollBy(0, delta);
            else el.scrollTop += delta;
        }
        anchor.current = null;
    }, [first, archive]);

    useLayoutEffect(() => {
        const el = list.current;
        if (!el || archive || (!done && !last)) return;
        if (atBottom.current) el.scrollTop = el.scrollHeight;
        else setUnread(true);
    }, [last, done, archive]);

    function previous() {
        const element = list.current?.querySelector("[data-message]");
        if (element && first)
            anchor.current = {
                id: first,
                top: element.getBoundingClientRect().top,
            };
        void loadOlder?.();
    }
    const participant = debate.participants.some(
        (person) => person.id === viewerId,
    );
    return (
        <div
            className={cn(
                "relative w-full lg:mt-4.75",
                (!done || archive) && "mt-4",
                // In the mobile Agora the title and controls decide how much
                // space is left. A long transcript must not grow the page.
                fillMobileSpace && "max-lg:min-h-32 max-lg:flex-1",
            )}
        >
            <div
                ref={list}
                role="log"
                aria-label={t("chat.thread")}
                aria-live={done ? "off" : "polite"}
                // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard users need to scroll the transcript.
                tabIndex={0}
                className={cn(
                    "flex w-full flex-col gap-3 focus-visible:outline-ring lg:gap-3.25",
                    !archive &&
                        "overflow-y-auto [overflow-anchor:none] [scrollbar-width:thin]",
                    done &&
                        !archive &&
                        "max-h-[clamp(20rem,calc(100dvh-20.5rem),44rem)] max-[360px]:max-h-[clamp(20rem,calc(100dvh-26rem),44rem)] lg:max-h-[clamp(20rem,calc(100dvh-25.625rem),44rem)]",
                    fillMobileSpace && "max-lg:absolute max-lg:inset-0",
                    !done &&
                        !fillMobileSpace &&
                        (composing
                            ? "max-h-[clamp(10rem,calc(100dvh-37.25rem),32rem)]"
                            : "max-h-[clamp(14rem,calc(100dvh-27.5rem),42rem)]"),
                    !done &&
                        (composing
                            ? "lg:max-h-[clamp(12rem,calc(100dvh-40.5rem),34rem)]"
                            : "lg:max-h-[clamp(14rem,calc(100dvh-32.5rem),42rem)]"),
                )}
                onScroll={(e) => {
                    const el = e.currentTarget;
                    atBottom.current =
                        el.scrollHeight - el.scrollTop - el.clientHeight < 45;
                    if (atBottom.current) setUnread(false);
                }}
            >
                {error ? (
                    <p
                        role="alert"
                        className="text-center text-sm text-muted-foreground"
                    >
                        {t("chat.failed")}{" "}
                        <button
                            type="button"
                            className="font-semibold underline"
                            onClick={() => void history.retry()}
                        >
                            {t("common.retry")}
                        </button>
                    </p>
                ) : (
                    loadOlder && (
                        <button
                            type="button"
                            className="mx-auto py-1 text-sm font-semibold text-accent-foreground hover:underline"
                            disabled={loading}
                            onClick={previous}
                        >
                            {loading ? t("common.loading") : t("chat.previous")}
                        </button>
                    )
                )}
                {!messages.length && !error && (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                        {loading
                            ? t("chat.loading")
                            : done
                              ? t("chat.empty")
                              : t("chat.starting")}
                    </p>
                )}
                {messages.map((message) => (
                    <MessageRow
                        key={message.id}
                        message={message}
                        user={debate.participants.find(
                            (p) => p.id === message.userId,
                        )}
                        participant={participant || (done && !archive)}
                        authenticated={!!viewerId}
                        connected={session.connected}
                        onSelect={history.select}
                    />
                ))}
                {children}
            </div>
            {unread && !archive && (
                <button
                    type="button"
                    className="absolute bottom-1 left-1/2 -translate-x-1/2 rounded-xl bg-primary px-3 py-1.5 text-sm text-primary-foreground"
                    onClick={() => {
                        if (list.current)
                            list.current.scrollTop = list.current.scrollHeight;
                        setUnread(false);
                    }}
                >
                    {done ? t("chat.end") : t("chat.latest")}
                </button>
            )}
        </div>
    );
}

// A timer tick does not change the messages already on screen.
const MessageRow = memo(function MessageRow({
    message,
    user,
    participant,
    authenticated,
    connected,
    onSelect,
}: {
    message: Message;
    user?: ParticipantDetails;
    participant: boolean;
    authenticated: boolean;
    connected: boolean;
    onSelect: DebateSession["history"]["select"];
}) {
    const t = useTranslations();

    const format = useFormatter();
    const against = user?.side === "AGAINST";
    const bubble = (
        <div
            className={cn(
                "min-w-0 w-fit max-w-[82.5%] rounded-2xl px-3.25 py-2.5 lg:max-w-[79.2%] lg:px-4.25 lg:py-3",
                against
                    ? "rounded-br-sm bg-camp-against"
                    : "rounded-bl-sm bg-camp-for",
            )}
        >
            <div
                className={cn(
                    "mb-0.75 flex items-center gap-1.75 text-sm leading-5 font-medium lg:mb-1 lg:leading-5.25",
                    against
                        ? "text-camp-against-foreground"
                        : "text-camp-for-foreground",
                )}
            >
                <strong className="min-w-0 tracking-[-0.014em] lg:text-[15px]">
                    {user?.username ?? t("common.participant")}
                </strong>
                {user && (
                    <span className="shrink-0 text-[13px] lg:text-sm">
                        {t(`side.${user.side}`)}
                    </span>
                )}
                <time
                    dateTime={message.createdAt}
                    className="ml-auto shrink-0 pl-1 text-xs text-muted-foreground lg:text-[13px]"
                >
                    {format.dateTime(new Date(message.createdAt), {
                        hour: "2-digit",
                        minute: "2-digit",
                        timeZone,
                    })}
                </time>
            </div>
            <p
                dir="auto"
                className="text-[15px] leading-5.25 whitespace-pre-wrap wrap-anywhere text-pretty lg:text-base lg:leading-5.75"
            >
                {message.content}
            </p>
        </div>
    );
    return (
        <div
            data-message={message.id}
            className={cn(
                "group flex shrink-0 items-end gap-1.75",
                against && "justify-end",
            )}
        >
            {bubble}
            <MessageReactions
                discreet={participant}
                message={message}
                against={against}
                authenticated={authenticated}
                onSelected={(type) => onSelect(message.id, type, !connected)}
            />
        </div>
    );
});
