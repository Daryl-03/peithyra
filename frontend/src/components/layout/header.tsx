"use client";

import { Popover } from "@base-ui/react/popover";
import { LogoutLink } from "@kinde-oss/kinde-auth-nextjs/components";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { SignInLink } from "@/features/debates/components/creation/debate-login-link";
import { MobileMenu } from "./mobile-menu";

type HeaderProps = {
    variant?: "landing" | "default";
    authenticated?: boolean;
    username?: string;
    menu?: ReactNode;
    children?: ReactNode;
};

function AccountMenu({ username }: { username: string }) {
    return (
        <Popover.Root>
            <Popover.Trigger className="block max-w-[25vw] truncate rounded-md hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring">
                {username}
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Positioner
                    align="end"
                    sideOffset={10}
                    className="z-50"
                >
                    <Popover.Popup
                        aria-label="Mon compte"
                        className="rounded-xl border bg-card p-1 text-[15px] font-medium shadow-sm"
                    >
                        <LogoutLink className="block rounded-lg px-4 py-3 hover:bg-secondary">
                            Se déconnecter
                        </LogoutLink>
                    </Popover.Popup>
                </Popover.Positioner>
            </Popover.Portal>
        </Popover.Root>
    );
}

export function Header({
    variant = "default",
    authenticated,
    username,
    menu,
    children,
}: HeaderProps) {
    const landing = variant === "landing";
    const account = authenticated ? (
        <LogoutLink>Se déconnecter</LogoutLink>
    ) : (
        <SignInLink className={landing ? "btn outlined signin" : undefined}>
            Se connecter
        </SignInLink>
    );

    const content = (
        <>
            <Link
                href="/"
                aria-label="Peithyra, accueil"
                className={
                    landing
                        ? "logo"
                        : "flex min-w-0 items-center gap-1.5 font-heading text-[clamp(20px,6.67vw,26px)] leading-[30px] font-extrabold tracking-[-0.055em] lg:gap-2 lg:text-[32px] lg:leading-9"
                }
            >
                {landing ? (
                    <Image
                        src="/peithyra/peithyra-logo.svg"
                        alt="Peithyra"
                        width={367}
                        height={82}
                    />
                ) : (
                    <>
                        <Image
                            className="shrink-0 lg:hidden"
                            src="/peithyra/symbol-mobile.svg"
                            alt=""
                            width={41}
                            height={25}
                        />
                        <Image
                            className="hidden lg:block"
                            src="/peithyra/symbol.svg"
                            alt=""
                            width={51}
                            height={31}
                        />
                        Peithyra
                    </>
                )}
            </Link>
            {authenticated === undefined ? (
                children
            ) : (
                <nav
                    aria-label="Navigation principale"
                    className={
                        landing
                            ? undefined
                            : "ml-auto flex items-center gap-0.5 md:gap-8"
                    }
                >
                    {landing ? (
                        account
                    ) : (
                        <div className="hidden text-[15px] font-semibold md:block">
                            {authenticated && username ? (
                                <AccountMenu username={username} />
                            ) : (
                                account
                            )}
                        </div>
                    )}
                    {children}
                    <MobileMenu account={account}>{menu}</MobileMenu>
                </nav>
            )}
        </>
    );

    if (landing) return <header className="wrap">{content}</header>;
    return (
        <header className="relative z-50 w-full">
            <div
                data-ui="header"
                className="mx-auto flex h-[68px] w-full items-center px-[18px] lg:h-[88px] lg:max-w-[1220px]"
            >
                {content}
            </div>
        </header>
    );
}
