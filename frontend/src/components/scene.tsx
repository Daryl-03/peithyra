import { cn } from "@/lib/utils";

const positions = {
    chercher: "bg-top-left",
    attendre: "bg-top-right",
    ecrire: "bg-bottom-left",
    rire: "bg-bottom-right",
};

export function Scene({
    name,
    className,
}: {
    name: keyof typeof positions;
    className?: string;
}) {
    return (
        <span
            className={cn(
                "peithyra-scene inline-block aspect-[1672/941] w-[var(--scene-width,192px)] max-w-full flex-none align-middle bg-[url(/peithyra/scenes.png)] bg-size-[200%_200%] bg-no-repeat mix-blend-multiply dark:bg-[url(/peithyra/scenes-dark.webp)] dark:mix-blend-normal",
                positions[name],
                className,
            )}
            data-scene={name}
            aria-hidden="true"
        />
    );
}
