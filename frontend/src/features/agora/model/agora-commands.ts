/**
 * Petits ordres internes à la page de l’Agora, entre le menu mobile et
 * l'expérience (ouverture de la recherche depuis le menu, INTERACTIONS.md).
 * Module local à la fonctionnalité : aucun service, aucune persistance.
 */

export type AgoraCommand = "open-search";

type Listener = (command: AgoraCommand) => void;

const listeners = new Set<Listener>();

export function onAgoraCommand(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function emitAgoraCommand(command: AgoraCommand): void {
    for (const listener of listeners) {
        listener(command);
    }
}
