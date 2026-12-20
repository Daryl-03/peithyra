"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Frontière d'architecture : le chemin décide quel habillage entoure la
 * page. `/` et `/agora` reçoivent le parcours accueil (en-tête neuf, fond
 * `.ph`, scène pleine hauteur en téléphone, sans pied dans le pliage) ;
 * toute autre route conserve l'en-tête, le conteneur et le pied
 * historiques, sans session ni démonstration injectée côté client. Les
 * éléments sont créés par le layout serveur et passés en slots.
 */
export function SiteChrome({
    homeHeader,
    legacyHeader,
    legacyFooter,
    children,
}: {
    homeHeader: ReactNode;
    legacyHeader: ReactNode;
    legacyFooter: ReactNode;
    children: ReactNode;
}) {
    const pathname = usePathname();
    const isHomePath = pathname === "/" || pathname === "/agora";

    if (!isHomePath) {
        return (
            <>
                {legacyHeader}
                <div className="max-w-6xl w-full xl:max-w-7xl mx-auto flex-1">
                    {children}
                </div>
                {legacyFooter}
            </>
        );
    }

    return (
        <div className="ph flex min-h-dvh w-full flex-col">
            {homeHeader}
            {children}
        </div>
    );
}
