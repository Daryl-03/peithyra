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
        // If the quota is reached, do not reuse an old proposition.
        clearCreationIntent();
    }
}

export function clearCreationIntent() {
    try {
        sessionStorage.removeItem(key);
    } catch {
        // The browser may block access to sessionStorage.
    }
}

export function readCreationIntent(): { proposition: string } | null {
    try {
        const raw = sessionStorage.getItem(key);
        if (raw === null) return null;

        const intent = JSON.parse(raw);
        if (
            typeof intent?.createdAt !== "number" ||
            typeof intent.proposition !== "string"
        ) {
            clearCreationIntent();
            return null;
        }
        const age = Date.now() - intent.createdAt;
        if (age < 0 || age >= lifetimeMs) {
            clearCreationIntent();
            return null;
        }
        return { proposition: intent.proposition };
    } catch {
        clearCreationIntent();
        return null;
    }
}

export function consumeCreationIntent() {
    const intent = readCreationIntent();
    if (intent) clearCreationIntent();
    return intent;
}
