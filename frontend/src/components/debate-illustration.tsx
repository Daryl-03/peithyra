import { cn } from "@/lib/utils";

// Decorative CSS images only download the artwork for the active theme.
export function DebateIllustration({ className }: { className?: string }) {
    return (
        <span
            data-ui="duo"
            aria-hidden="true"
            className={cn(
                "block aspect-[1672/941] bg-[url(/peithyra/replique.webp)] bg-contain bg-center bg-no-repeat dark:bg-[url(/peithyra/replique-dark.webp)]",
                className,
            )}
        />
    );
}
