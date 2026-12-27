import { useLayoutEffect, useState } from "react";
import type { DebateDetails } from "../model/debate-details";

// Derive each tick from the absolute server deadline, including after tab suspension.
export function useTurnClock(debate: DebateDetails, offset: number) {
    const [time, setTime] = useState<number | null>(null);
    const start = debate.activeTurn
        ? Date.parse(debate.activeTurn.startedAt)
        : null;
    const duration = debate.format.turnTimeLimitSeconds;
    const deadline = start === null ? null : start + duration * 1000;
    useLayoutEffect(() => {
        if (deadline === null) return;
        let timer: number;
        function tick() {
            window.clearTimeout(timer);
            const now = Date.now();
            setTime(now);
            const left = (deadline ?? 0) - offset - now;
            if (left > 0)
                timer = window.setTimeout(tick, (left % 1000 || 1000) + 1);
        }
        tick();
        document.addEventListener("visibilitychange", tick);
        return () => {
            window.clearTimeout(timer);
            document.removeEventListener("visibilitychange", tick);
        };
    }, [deadline, offset]);
    const now = time === null ? null : time + offset;
    return {
        deadline,
        countdown:
            start !== null &&
            now !== null &&
            debate.activeTurn?.turnNumber === 1 &&
            debate.activeTurn.interventionNumber === 1
                ? Math.max(0, Math.ceil((start - now) / 1000))
                : 0,
        seconds:
            deadline !== null && now !== null
                ? Math.max(
                      0,
                      Math.min(duration, Math.ceil((deadline - now) / 1000)),
                  )
                : null,
    };
}
