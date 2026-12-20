const key = "peithyra:debate-creation";
const lifetimeMs = 10 * 60 * 1000;

export function saveCreationIntent({
    proposition = "",
}: {
    proposition?: string;
}) {
    try {
        sessionStorage.setItem(
            key,
            JSON.stringify({ proposition, createdAt: Date.now() }),
        );
    } catch {
        // Si le quota est atteint, ne pas réutiliser une ancienne proposition.
        clearCreationIntent();
    }
}

export function clearCreationIntent() {
    try {
        sessionStorage.removeItem(key);
    } catch {
        // Le navigateur peut interdire l'accès à sessionStorage.
    }
}

export function consumeCreationIntent(): { proposition: string } | null {
    try {
        const raw = sessionStorage.getItem(key);
        if (raw === null) return null;
        // Retirer avant la lecture pour ne jamais rejouer une entrée invalide.
        sessionStorage.removeItem(key);
        const intent = JSON.parse(raw);
        if (
            typeof intent?.createdAt !== "number" ||
            typeof intent.proposition !== "string"
        ) {
            return null;
        }
        const age = Date.now() - intent.createdAt;
        if (age < 0 || age >= lifetimeMs) return null;
        return { proposition: intent.proposition };
    } catch {
        return null;
    }
}
