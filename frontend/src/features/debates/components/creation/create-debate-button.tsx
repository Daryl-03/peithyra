"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { readCreationIntent } from "./debate-creation-intent";
import { CreateDebateLink } from "./debate-login-link";

const actionClass =
    "inline-flex h-10.5 min-w-24.5 flex-none items-center justify-center gap-1.75 rounded-xl bg-primary px-3 text-[14px] font-semibold leading-5 text-primary-foreground lg:h-11.5 lg:min-w-45.75 lg:px-4.5 lg:text-[15px] lg:leading-5.25 hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-ring";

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
    return authenticated ? (
        <NewDebateLink />
    ) : (
        <CreateDebateLink className={actionClass}>
            <LaunchLabel />
        </CreateDebateLink>
    );
}

export function NewDebateLink() {
    return (
        <Link href="/debates/new" prefetch={false} className={actionClass}>
            <LaunchLabel />
        </Link>
    );
}

function LaunchLabel() {
    return (
        <>
            <Image
                className="monochrome-icon"
                src="/peithyra/icons/plus.svg"
                width={17}
                height={17}
                alt=""
            />
            <span className="hidden md:inline">Lancer un débat</span>
            <span className="md:hidden">Lancer</span>
        </>
    );
}
