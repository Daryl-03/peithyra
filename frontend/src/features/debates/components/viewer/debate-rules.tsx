import type { DebateFormat } from "../../model/debate-details";

function formatDuration(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    if (!minutes) return `${rest} s`;
    return `${minutes} min${rest ? ` ${rest} s` : ""}`;
}

export function DebateRules({
    format,
    compact = false,
}: {
    format?: DebateFormat;
    compact?: boolean;
}) {
    if (
        !format ||
        format.numberOfTurns <= 0 ||
        format.turnTimeLimitSeconds <= 0
    )
        return null;
    const duration = formatDuration(format.turnTimeLimitSeconds);
    if (compact)
        return (
            <div>
                <h3 className="text-[14px] font-bold leading-5 text-foreground">
                    Les règles
                </h3>
                <ul className="mt-1.5 flex flex-col gap-1 text-[15px] leading-5.5 text-foreground">
                    <li>Écrit, en alternance</li>
                    <li>Nombre de tours : {format.numberOfTurns}</li>
                    <li>Temps par réponse : {duration}</li>
                </ul>
            </div>
        );
    const rules = [
        ["Format", "Écrit, en alternance"],
        ["Nombre de tours", format.numberOfTurns],
        ["Temps par réponse", duration],
    ];
    return (
        <>
            <div
                aria-hidden="true"
                className="mt-4 border-t border-muted lg:mt-5.75"
            />
            <div className="mt-4 grid grid-cols-3 gap-4 lg:mt-5.75">
                {rules.map(([name, value]) => (
                    <div key={name}>
                        <p className="text-[14px] leading-5 text-muted-foreground">
                            {name}
                        </p>
                        <p className="mt-1 text-[16px] font-bold leading-5.5 text-foreground lg:text-[18px] lg:leading-6">
                            {value}
                        </p>
                    </div>
                ))}
            </div>
        </>
    );
}
