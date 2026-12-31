"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { readCreationIntent } from "./debate-creation-intent";
import { CreateDebateLink } from "./debate-login-link";

const actionClass =
    "inline-flex h-10.5 min-w-24.5 @max-[360px]/header:min-w-0 @max-[360px]/header:px-2.5 flex-none items-center justify-center gap-1.75 rounded-xl bg-primary px-3 text-[14px] font-semibold leading-5 text-primary-foreground lg:h-11.5 lg:min-w-45.75 lg:px-4.5 lg:text-[15px] lg:leading-5.25 hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-ring";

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
    const t = useTranslations();

    return (
        <>
            <Image
                className="monochrome-icon @max-[360px]/header:hidden"
                src="/peithyra/icons/plus.svg"
                width={17}
                height={17}
                alt=""
            />
            <span className="hidden md:inline">{t("nav.start")}</span>
            <span className="md:hidden">{t("nav.shortStart")}</span>
        </>
    );
}
