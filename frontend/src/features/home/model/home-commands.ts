/**
 * Petits ordres internes à la page d'accueil, entre le menu mobile et
 * l'expérience (ouverture de la recherche depuis le menu, INTERACTIONS.md).
 * Module local à la fonctionnalité : aucun service, aucune persistance.
 */

export type HomeCommand = "open-search";

type Listener = (command: HomeCommand) => void;

const listeners = new Set<Listener>();

export function onHomeCommand(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function emitHomeCommand(command: HomeCommand): void {
    for (const listener of listeners) {
        listener(command);
    }
}
