"use client";

import { Popover } from "@base-ui/react/popover";
import { LogoutLink } from "@kinde-oss/kinde-auth-nextjs/components";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { SignInLink } from "@/features/debates/components/creation/debate-login-link";
import { AppearanceSelect } from "./appearance-select";
import { MobileMenu } from "./mobile-menu";

type HeaderProps = {
    variant?: "landing" | "default";
    authenticated?: boolean;
    username?: string;
    menu?: ReactNode;
    children?: ReactNode;
};

function HeaderMenu({ username }: { username?: string }) {
    return (
        <Popover.Root>
            <Popover.Trigger className="block max-w-[25vw] truncate rounded-md hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring">
                {username ?? "Apparence"}
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Positioner
                    align="end"
                    sideOffset={10}
                    className="z-50"
                >
                    <Popover.Popup
                        aria-label={username ? "Mon compte" : "Apparence"}
                        className="rounded-xl border bg-card p-1 text-[15px] font-medium shadow-sm"
                    >
                        <div className="px-4">
                            <AppearanceSelect />
                        </div>
                        {username && (
                            <LogoutLink className="block rounded-lg px-4 py-3 hover:bg-secondary">
                                Se déconnecter
                            </LogoutLink>
                        )}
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
    const contact = usePathname() === "/contact";
    const contactLink = (
        <Link
            href="/contact"
            aria-current={contact ? "page" : undefined}
            className="font-semibold hover:text-accent-foreground aria-[current=page]:text-camp-for-strong"
        >
            Aide et contact
        </Link>
    );
    const account = authenticated ? (
        <LogoutLink>Se déconnecter</LogoutLink>
    ) : (
        <SignInLink
            className={
                landing
                    ? "inline-flex min-h-11 items-center justify-center rounded-[11px] border-[1.4px] border-foreground px-5 font-semibold hover:bg-primary hover:text-primary-foreground"
                    : undefined
            }
        >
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
                        ? "w-37 md:w-44.75"
                        : "flex min-w-0 items-center gap-1.5 font-heading text-[clamp(20px,6.67vw,26px)] leading-7.5 font-extrabold tracking-[-0.055em] lg:gap-2 lg:text-[32px] lg:leading-9"
                }
            >
                {landing ? (
                    <Image
                        src="/peithyra/peithyra-logo.svg"
                        alt="Peithyra"
                        className="h-auto w-full"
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
                            ? "flex items-center gap-[clamp(26px,3vw,46px)] text-[15.5px]"
                            : "ml-auto flex items-center gap-0.5 md:gap-5 lg:gap-8"
                    }
                >
                    {!(authenticated && username) && (
                        <div className="hidden text-[15px] font-semibold md:block">
                            <HeaderMenu />
                        </div>
                    )}
                    <div className="hidden text-[15px] md:block">
                        {contactLink}
                    </div>
                    <div className="hidden text-[15px] font-semibold md:block">
                        {authenticated && username ? (
                            <HeaderMenu username={username} />
                        ) : (
                            account
                        )}
                    </div>
                    {children}
                    <MobileMenu account={account}>
                        {menu}
                        {contactLink}
                    </MobileMenu>
                </nav>
            )}
        </>
    );

    if (landing)
        return (
            <header className="mx-auto flex h-17 w-[min(100%-clamp(36px,10.5vw,64px),1240px)] items-center justify-between tracking-[-0.009em] md:h-[clamp(86px,11.8svh,110px)] md:w-[min(100%-clamp(64px,12.9vw,248px),1240px)]">
                {content}
            </header>
        );
    return (
        <header className="relative z-50 w-full">
            <div
                data-ui="header"
                className="mx-auto flex h-17 w-full items-center px-4.5 lg:h-22 lg:max-w-305"
            >
                {content}
            </div>
        </header>
    );
}
