export const SUGGESTED_TOPIC = "Les musées devraient être gratuits.";
export const creationModes = ["1", "musees"] as const;
export type CreationMode = (typeof creationModes)[number];

export function parseCreationMode(value: unknown) {
    return creationModes.find((mode) => mode === value);
}

export function agoraUrl(create?: CreationMode) {
    return create ? `/agora?create=${create}` : "/agora";
}
