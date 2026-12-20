export function Scene({
    name,
}: {
    name: "chercher" | "attendre" | "ecrire" | "rire";
}) {
    return (
        <span className="peithyra-scene" data-scene={name} aria-hidden="true" />
    );
}
