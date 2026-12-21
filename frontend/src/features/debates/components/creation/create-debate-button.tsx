"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { readCreationIntent } from "./debate-creation-intent";
import { CreateDebateLink } from "./debate-login-link";

const actionClass =
    "inline-flex h-[42px] min-w-[98px] flex-none items-center justify-center gap-[7px] rounded-xl bg-primary px-3 text-[14px] font-semibold leading-[20px] text-primary-foreground lg:h-[46px] lg:min-w-[183px] lg:px-[18px] lg:text-[15px] lg:leading-[21px] hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-ring";

export function CreateDebateButton({
    authenticated,
}: {
    authenticated: boolean;
}) {
    const router = useRouter();
    useEffect(() => {
        // Keep the suggested topic in this tab until the editor is mounted.
        if (authenticated && readCreationIntent())
            router.replace("/debates/new");
    }, [authenticated, router]);
    const label = (
        <>
            <Image
                src="/peithyra/icons/plus.svg"
                width={17}
                height={17}
                alt=""
            />
            <span className="hidden md:inline">Lancer un débat</span>
            <span className="md:hidden">Lancer</span>
        </>
    );
    return authenticated ? (
        <Link href="/debates/new" prefetch={false} className={actionClass}>
            {label}
        </Link>
    ) : (
        <CreateDebateLink className={actionClass}>{label}</CreateDebateLink>
    );
}
