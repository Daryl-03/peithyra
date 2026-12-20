"use client";

import { LoginLink } from "@kinde-oss/kinde-auth-nextjs/components";
import type { MouseEvent, ReactNode } from "react";
import {
    clearCreationIntent,
    saveCreationIntent,
} from "../model/debate-creation-intent";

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
    return (
        <LoginLink
            {...props}
            onClick={(event) => {
                if (sameTab(event)) saveCreationIntent({ proposition });
            }}
        />
    );
}

export function SignInLink(props: LinkProps) {
    return (
        <LoginLink
            {...props}
            onClick={(event) => {
                // Une connexion ordinaire annule une tentative de création abandonnée.
                if (sameTab(event)) clearCreationIntent();
            }}
        />
    );
}
