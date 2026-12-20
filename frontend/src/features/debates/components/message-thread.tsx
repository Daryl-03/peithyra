"use client";

import { SmilePlus } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ParticipantSummary } from "@/features/debates/model/debate-summary";
import type { DebateMessage } from "@/features/debates/model/types";
import { cn } from "@/lib/utils";
import { dedupeMessages, sortMessages } from "../model/thread";
import { formatClockLabel } from "../model/time";

const CAMP_TEXT: Record<string, string> = {
    FOR: "text-ph-for",
    AGAINST: "text-ph-against",
};

const CAMP_LABEL: Record<string, string> = {
    FOR: "Pour",
    AGAINST: "Contre",
};

const BUBBLE_SIDE: Record<string, string> = {
    FOR: "rounded-bl-[4px] bg-ph-for-tint",
    AGAINST: "rounded-br-[4px] bg-ph-against-tint",
};

/** Géométrie estimée de la palette (frames 08 et 09) en pixels. */
const PALETTE = { width: 214, height: 56, margin: 8, gap: 4 };

const DEFAULT_EMPTY_LABEL =
    "Les messages de ce débat ne sont pas encore disponibles.";

/**
 * Fil du direct : bulles alignées à gauche (camp pour) ou à droite (camp
 * contre), réactions en pastilles blanches hors bulle, côté extérieur.
 *
 * En démonstration, la pastille d'ajout ouvre une palette locale (frame 08) :
 * le même emoji retire la réaction, un autre la remplace. Aucune écriture
 * backend, aucun stockage persistant. Hors démonstration, ni pastilles ni
 * boutons.
 *
 * Maintien de la lecture (INTERACTIONS.md) : tant que le bas du fil reste
 * proche, le fil suit ; sinon un bouton « Nouveaux messages » apparaît.
 *
 * En direct sur téléphone, le fil reste une fenêtre interne de 363 px vers
 * les dernières répliques ; une archive (débats terminé) peut s'ouvrir en
 * page complète (DESIGN_SYSTEM.md, « Bulles et réactions ») : le fil s'étale
 * alors dans la page au lieu d'imbriquer une seconde zone de défilement.
 */
export function MessageThread({
    debateId,
    messages,
    participants,
    timeZone,
    interactive,
    reactionPalette,
    archive = false,
    emptyLabel,
    className,
}: {
    debateId: string;
    messages: DebateMessage[];
    participants: ParticipantSummary[];
    timeZone: string;
    interactive: boolean;
    reactionPalette: string[];
    archive?: boolean;
    /** Libellé d'un fil vide ; défaut : la formulation du fil du direct. */
    emptyLabel?: string;
    className?: string;
}) {
    const scrollRef = useRef<HTMLDivElement>(null);
    const paletteRef = useRef<HTMLDivElement>(null);
    const triggerRefs = useRef(new Map<string, HTMLButtonElement>());
    const bubbleRefs = useRef(new Map<string, HTMLDivElement>());
    const ordered = useMemo(
        () => dedupeMessages(sortMessages(messages)),
        [messages],
    );
    const byId = useMemo(
        () => new Map(participants.map((p) => [p.id, p])),
        [participants],
    );

    const [myReactions, setMyReactions] = useState<Record<string, string>>({});
    const [openPalette, setOpenPalette] = useState<string | null>(null);
    const [palettePos, setPalettePos] = useState<{
        left: number;
        top: number;
    } | null>(null);
    const [hasNew, setHasNew] = useState(false);
    const followThread = useRef(true);
    const prevCountRef = useRef(ordered.length);

    const emojis = useMemo(
        () => reactionPalette.filter(Boolean),
        [reactionPalette],
    );

    const closePalette = useCallback((restoreFocus: boolean) => {
        setOpenPalette((current) => {
            if (current && restoreFocus) {
                triggerRefs.current.get(current)?.focus();
            }
            return null;
        });
    }, []);

    // Changement de débat : on ouvre sur la fin des échanges et on repart
    // d'un fil vierge (réactions locales et palette remises à zéro).
    // biome-ignore lint/correctness/useExhaustiveDependencies: la remise à zéro ne vise que le changement de débat ; l'arrivée de messages est gérée par l'effet « Arrivée de messages » ci-dessous et ordered.length ne doit pas la redéclencher
    useEffect(() => {
        const node = scrollRef.current;
        if (node) node.scrollTop = node.scrollHeight;
        prevCountRef.current = ordered.length;
        setHasNew(false);
        setOpenPalette(null);
        followThread.current = true;
        setMyReactions({});
    }, [debateId]);

    // Arrivée de messages : le fil suit si le bas reste proche (moins de
    // 48 px), sinon un bouton « Nouveaux messages » signale la suite.
    useEffect(() => {
        const previous = prevCountRef.current;
        prevCountRef.current = ordered.length;
        if (ordered.length <= previous) return;
        const node = scrollRef.current;
        if (!node) return;
        if (followThread.current) {
            node.scrollTop = node.scrollHeight;
            setHasNew(false);
        } else {
            setHasNew(true);
        }
    }, [ordered.length]);

    // Palette : Escape, clic extérieur et défilement la ferment ; le focus
    // revient au déclencheur.
    useEffect(() => {
        if (!openPalette) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            event.stopPropagation();
            closePalette(true);
        };
        const onPointerDown = (event: PointerEvent) => {
            const target = event.target as Node | null;
            if (!target) return;
            if (paletteRef.current?.contains(target)) return;
            if (triggerRefs.current.get(openPalette)?.contains(target)) return;
            closePalette(true);
        };
        // Un événement de défilement antérieur au clic peut arriver après
        // l’ouverture. Fermer uniquement si la bulle a effectivement bougé.
        const anchor =
            bubbleRefs.current.get(openPalette) ??
            triggerRefs.current.get(openPalette);
        const initial = anchor?.getBoundingClientRect();
        const onScroll = () => {
            const rect = anchor?.getBoundingClientRect();
            if (
                !rect ||
                rect.top !== initial?.top ||
                rect.left !== initial?.left
            )
                closePalette(false);
        };
        const onResize = () => closePalette(false);
        document.addEventListener("keydown", onKeyDown);
        document.addEventListener("pointerdown", onPointerDown);
        window.addEventListener("resize", onResize);
        window.addEventListener("scroll", onScroll, true);
        return () => {
            document.removeEventListener("keydown", onKeyDown);
            document.removeEventListener("pointerdown", onPointerDown);
            window.removeEventListener("resize", onResize);
            window.removeEventListener("scroll", onScroll, true);
        };
    }, [openPalette, closePalette]);

    // La palette se centre sur la bulle du message et se pose juste sous
    // elle (frame 08) ; le déclencheur ne sert que de repli et de cible de
    // retour du focus.
    const openAt = useCallback((id: string) => {
        const anchor =
            bubbleRefs.current.get(id) ?? triggerRefs.current.get(id);
        if (!anchor) return;
        const rect = anchor.getBoundingClientRect();
        const { width, height, margin, gap } = PALETTE;
        let left = rect.left + rect.width / 2 - width / 2;
        left = Math.min(
            Math.max(left, margin),
            window.innerWidth - width - margin,
        );
        let top = rect.bottom + gap;
        if (top + height > window.innerHeight - margin) {
            top = rect.top - height - gap;
        }
        top = Math.min(
            Math.max(top, margin),
            window.innerHeight - height - margin,
        );
        setPalettePos({ left, top });
        setOpenPalette(id);
    }, []);

    const pickEmoji = useCallback(
        (messageId: string, emoji: string) => {
            setMyReactions((previous) => {
                const next = { ...previous };
                // Le même emoji retire ma réaction ; un autre la remplace.
                if (next[messageId] === emoji) delete next[messageId];
                else next[messageId] = emoji;
                return next;
            });
            // Le bouton de la palette disparaît : le focus revient au
            // déclencheur du message.
            closePalette(true);
        },
        [closePalette],
    );

    if (ordered.length === 0) {
        return (
            <div className={cn("relative", className)}>
                <div
                    data-ui="thread"
                    className={cn(
                        !archive &&
                            "max-h-[363px] overflow-y-auto lg:max-h-none lg:overflow-visible",
                    )}
                >
                    <p className="py-6 text-center text-[14px] leading-[20px] text-ph-ink-soft">
                        {emptyLabel ?? DEFAULT_EMPTY_LABEL}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className={cn("relative", className)}>
            <div
                ref={scrollRef}
                onScroll={({ currentTarget: node }) => {
                    followThread.current =
                        node.scrollHeight - node.scrollTop - node.clientHeight <
                        48;
                    if (followThread.current) setHasNew(false);
                }}
                data-ui="thread"
                className={cn(
                    "flex flex-col gap-[12px] lg:gap-[13px]",
                    !archive &&
                        "max-h-[363px] overflow-y-auto lg:max-h-none lg:overflow-visible",
                )}
            >
                {ordered.map((message) => {
                    const author = byId.get(message.authorId);
                    const side = author?.side ?? "FOR";
                    const name = author?.username ?? "Participant";
                    const isLeft = side === "FOR";
                    const row = (
                        <ReactionRow
                            message={message}
                            mine={myReactions[message.id] ?? null}
                            open={openPalette === message.id}
                            onToggle={(id) =>
                                openPalette === id
                                    ? closePalette(true)
                                    : openAt(id)
                            }
                            registerTrigger={(id, element) => {
                                if (element)
                                    triggerRefs.current.set(id, element);
                                else triggerRefs.current.delete(id);
                            }}
                        />
                    );
                    return (
                        <div
                            key={message.id}
                            className={cn(
                                "flex items-end gap-[7px]",
                                isLeft ? "justify-start" : "justify-end",
                            )}
                        >
                            {!isLeft && interactive ? row : null}
                            <div
                                ref={(element) => {
                                    if (element)
                                        bubbleRefs.current.set(
                                            message.id,
                                            element,
                                        );
                                    else bubbleRefs.current.delete(message.id);
                                }}
                                className={cn(
                                    "w-fit max-w-[82%] rounded-[16px] px-[13px] py-[10px] lg:px-[17px] lg:py-[12px]",
                                    BUBBLE_SIDE[side],
                                )}
                            >
                                <p className="flex items-baseline gap-1.5">
                                    <span
                                        className={cn(
                                            "text-[14px] font-bold leading-[20px] [overflow-wrap:anywhere] lg:text-[15px] lg:leading-[21px]",
                                            CAMP_TEXT[side],
                                        )}
                                    >
                                        {name}
                                    </span>
                                    {author ? (
                                        <span
                                            className={cn(
                                                "text-[13px] font-medium leading-[20px] lg:text-[14px] lg:leading-[21px]",
                                                CAMP_TEXT[side],
                                            )}
                                        >
                                            {CAMP_LABEL[side]}
                                        </span>
                                    ) : null}
                                    <span className="ph-numeric ml-auto pl-2 text-[12px] font-medium leading-[20px] text-ph-ink-soft lg:text-[13px] lg:leading-[21px]">
                                        {formatClockLabel(message.at, timeZone)}
                                    </span>
                                </p>
                                <p className="mt-[3px] text-[15px] leading-[21px] text-ph-ink [overflow-wrap:anywhere] lg:mt-[4px] lg:text-[16px] lg:leading-[23px]">
                                    {message.body}
                                </p>
                            </div>
                            {isLeft && interactive ? row : null}
                        </div>
                    );
                })}
            </div>
            {hasNew ? (
                <button
                    type="button"
                    onClick={() => {
                        const node = scrollRef.current;
                        if (node) node.scrollTop = node.scrollHeight;
                        setHasNew(false);
                    }}
                    className="absolute bottom-[10px] left-1/2 -translate-x-1/2 rounded-full border border-ph-line-soft bg-ph-surface px-4 py-2 text-[13px] font-semibold leading-[18px] text-ph-ink shadow-[0_4px_14px_rgba(27,27,32,0.12)] focus-visible:outline-2 focus-visible:outline-ph-for"
                >
                    Nouveaux messages
                </button>
            ) : null}
            {openPalette && palettePos ? (
                /* biome-ignore lint/a11y/useSemanticElements: div[role=group] + aria-label est un regroupement accessible standard (WAI-ARIA) ; fieldset introduirait des styles par défaut (bordure, padding, min-inline-size) qui altéreraient la géométrie mesurée de la palette en position fixed */
                <div
                    ref={paletteRef}
                    role="group"
                    aria-label="Palette de réactions"
                    className="fixed z-50 flex items-center justify-center gap-1 rounded-full border border-ph-line-soft bg-ph-surface shadow-[0_8px_24px_rgba(27,27,32,0.16)]"
                    style={{
                        left: palettePos.left,
                        top: palettePos.top,
                        width: PALETTE.width,
                        height: PALETTE.height,
                    }}
                >
                    {emojis.map((emoji) => (
                        <button
                            key={emoji}
                            type="button"
                            aria-label={`Réagir avec ${emoji}`}
                            aria-pressed={myReactions[openPalette] === emoji}
                            onClick={() => pickEmoji(openPalette, emoji)}
                            className="grid h-9 w-9 place-items-center rounded-full text-[19px] leading-none hover:bg-ph-bg focus-visible:outline-2 focus-visible:outline-ph-for"
                        >
                            <span aria-hidden="true">{emoji}</span>
                        </button>
                    ))}
                </div>
            ) : null}
        </div>
    );
}

/**
 * Rangée de réactions : pastilles blanches pour les compteurs (mon emoji
 * compté une fois de plus), puis bouton d'ajout discret. Côté extérieur à
 * la bulle, aligné en bas.
 */
function ReactionRow({
    message,
    mine,
    open,
    onToggle,
    registerTrigger,
}: {
    message: DebateMessage;
    mine: string | null;
    open: boolean;
    onToggle: (id: string) => void;
    registerTrigger: (id: string, element: HTMLButtonElement | null) => void;
}) {
    const reactions = mine
        ? message.reactions.some((reaction) => reaction.emoji === mine)
            ? message.reactions.map((reaction) =>
                  reaction.emoji === mine
                      ? { ...reaction, count: reaction.count + 1 }
                      : reaction,
              )
            : [...message.reactions, { emoji: mine, count: 1 }]
        : message.reactions;

    return (
        <div className="flex flex-none items-end gap-[7px] pb-[2px]">
            {reactions.map((reaction) => (
                <span
                    key={reaction.emoji}
                    className="inline-flex items-center gap-1 rounded-full border border-ph-line-soft bg-ph-surface px-2.5 py-1 text-[13px] font-bold leading-[18px] text-ph-ink"
                >
                    <span aria-hidden="true">{reaction.emoji}</span>
                    <span className="sr-only">réactions</span>
                    <span className="ph-numeric">{reaction.count}</span>
                </span>
            ))}

            <button
                type="button"
                ref={(element) => registerTrigger(message.id, element)}
                aria-label="Ajouter une réaction à ce message"
                aria-expanded={open}
                aria-haspopup="true"
                onClick={() => onToggle(message.id)}
                className="grid h-8 w-8 place-items-center rounded-full text-ph-ink-soft hover:text-ph-ink focus-visible:outline-2 focus-visible:outline-ph-for"
            >
                <SmilePlus aria-hidden="true" className="h-4 w-4" />
            </button>
        </div>
    );
}
