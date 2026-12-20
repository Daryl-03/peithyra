"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function SiteChrome({
    legacyHeader,
    legacyFooter,
    children,
}: {
    legacyHeader: ReactNode;
    legacyFooter: ReactNode;
    children: ReactNode;
}) {
    const pathname = usePathname();
    if (pathname === "/" || pathname === "/agora") return children;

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
