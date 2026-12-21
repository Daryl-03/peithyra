import { LogoutLink } from "@kinde-oss/kinde-auth-nextjs/components";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { SignInLink } from "@/features/debates/components/creation/debate-login-link";
import { cn } from "@/lib/utils";
import { MobileMenu } from "./mobile-menu";

type HeaderProps = {
    variant?: "landing" | "default" | "compact";
    authenticated?: boolean;
    menu?: ReactNode;
    children?: ReactNode;
};

export function Header({
    variant = "default",
    authenticated,
    menu,
    children,
}: HeaderProps) {
    const landing = variant === "landing";
    const compact = variant === "compact";
    const account =
        authenticated === undefined ? null : authenticated ? (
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
                        : cn(
                              "flex items-center",
                              compact ? "mr-3 min-w-0" : "flex-none",
                          )
                }
            >
                <Image
                    src="/peithyra/peithyra-logo.svg"
                    alt="Peithyra"
                    width={367}
                    height={82}
                    className={
                        landing
                            ? undefined
                            : cn(
                                  "h-[28px] w-auto lg:h-[40px]",
                                  compact && "object-contain",
                              )
                    }
                />
            </Link>
            {account ? (
                <nav
                    aria-label="Navigation principale"
                    className={
                        landing
                            ? undefined
                            : "ml-auto flex items-center gap-3 md:gap-8"
                    }
                >
                    {landing ? (
                        account
                    ) : (
                        <div
                            className={
                                compact
                                    ? "whitespace-nowrap text-sm font-medium hover:text-accent-foreground"
                                    : "hidden text-[15px] font-medium hover:text-accent-foreground md:block"
                            }
                        >
                            {account}
                        </div>
                    )}
                    {children}
                    {!compact && (
                        <MobileMenu account={account}>{menu}</MobileMenu>
                    )}
                </nav>
            ) : (
                children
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
