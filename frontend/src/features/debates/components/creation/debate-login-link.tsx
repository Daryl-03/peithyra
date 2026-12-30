"use client";

import { LoginLink } from "@kinde-oss/kinde-auth-nextjs/components";
import { useLocale } from "next-intl";
import type { MouseEvent, ReactNode } from "react";
import {
    clearCreationIntent,
    saveCreationIntent,
} from "./debate-creation-intent";

type LinkProps = { children: ReactNode; className?: string };

function sameTab(event: MouseEvent<HTMLAnchorElement>) {
    return (
        !event.defaultPrevented &&
        event.button === 0 &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey &&
        !event.altKey
    );
}

export function CreateDebateLink({
    proposition,
    ...props
}: LinkProps & { proposition?: string }) {
    const locale = useLocale();
    return (
        <LoginLink
            authUrlParams={{ lang: locale }}
            {...props}
            onClick={(event) => {
                if (sameTab(event)) saveCreationIntent({ proposition });
            }}
        />
    );
}

export function SignInLink(props: LinkProps) {
    const locale = useLocale();
    return (
        <LoginLink
            authUrlParams={{ lang: locale }}
            {...props}
            onClick={(event) => {
                // An ordinary sign-in cancels an abandoned creation attempt.
                if (sameTab(event)) clearCreationIntent();
            }}
        />
    );
}
