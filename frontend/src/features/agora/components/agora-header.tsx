import { LoginLink, LogoutLink } from "@kinde-oss/kinde-auth-nextjs/components";
import { Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { agoraUrl, type CreationMode } from "../model/creation";
import { AgoraMenu } from "./agora-menu";
import { NewDebateDialog } from "./new-debate-dialog";

const actionClass =
    "inline-flex h-[40px] flex-none items-center gap-1.5 rounded-[12px] bg-ph-ink px-4 text-[14px] font-semibold leading-[20px] text-ph-surface lg:h-[46px] lg:px-5 lg:text-[15px] lg:leading-[21px] hover:bg-ph-for focus-visible:outline-2 focus-visible:outline-ph-for";

export function AgoraHeader({
    authenticated,
    create,
}: {
    authenticated: boolean;
    create?: CreationMode;
}) {
    const account = authenticated ? (
        <LogoutLink>Se déconnecter</LogoutLink>
    ) : (
        <LoginLink>Se connecter</LoginLink>
    );
    const label = (
        <>
            <Plus aria-hidden="true" size={17} />
            <span className="hidden md:inline">Lancer un débat</span>
            <span className="md:hidden">Lancer</span>
        </>
    );
    return (
        <AgoraHeaderFrame>
            <nav
                aria-label="Principal"
                className="ml-auto flex items-center gap-3 md:gap-8"
            >
                <div className="hidden text-[15px] font-medium hover:text-ph-for md:block">
                    {account}
                </div>
                {authenticated ? (
                    <NewDebateDialog
                        create={create}
                        trigger={
                            <button type="button" className={actionClass}>
                                {label}
                            </button>
                        }
                    />
                ) : (
                    <LoginLink
                        postLoginRedirectURL={agoraUrl("1")}
                        className={actionClass}
                    >
                        {label}
                    </LoginLink>
                )}
                <AgoraMenu account={account} />
            </nav>
        </AgoraHeaderFrame>
    );
}

export function AgoraHeaderFrame({ children }: { children: React.ReactNode }) {
    return (
        <header className="relative z-50 w-full">
            <div
                data-ui="header"
                className="mx-auto flex h-[68px] w-full items-center px-[18px] lg:h-[88px] lg:max-w-[1220px]"
            >
                <Link
                    href="/"
                    aria-label="Peithyra, accueil"
                    className="flex flex-none items-center"
                >
                    <Image
                        src="/peithyra/peithyra-logo.svg"
                        alt="Peithyra"
                        width={367}
                        height={82}
                        className="h-[28px] w-auto lg:h-[40px]"
                    />
                </Link>
                {children}
            </div>
        </header>
    );
}
