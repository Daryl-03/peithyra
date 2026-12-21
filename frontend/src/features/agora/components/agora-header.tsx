import { LogoutLink } from "@kinde-oss/kinde-auth-nextjs/components";
import { Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { DialogClose } from "@/components/ui/dialog";
import { CreateDebateDialog } from "@/features/debates/components/creation/create-debate-dialog";
import {
    CreateDebateLink,
    SignInLink,
} from "@/features/debates/components/creation/debate-login-link";

const actionClass =
    "inline-flex h-[40px] flex-none items-center gap-1.5 rounded-[12px] bg-primary px-4 text-[14px] font-semibold leading-[20px] text-primary-foreground lg:h-[46px] lg:px-5 lg:text-[15px] lg:leading-[21px] hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-ring";

export function AgoraHeader({
    authenticated,
    onSearch,
}: {
    authenticated: boolean;
    onSearch?: () => void;
}) {
    const account = authenticated ? (
        <LogoutLink>Se déconnecter</LogoutLink>
    ) : (
        <SignInLink>Se connecter</SignInLink>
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
                <div className="hidden text-[15px] font-medium hover:text-accent-foreground md:block">
                    {account}
                </div>
                {authenticated ? (
                    <CreateDebateDialog
                        trigger={
                            <button type="button" className={actionClass}>
                                {label}
                            </button>
                        }
                    />
                ) : (
                    <CreateDebateLink className={actionClass}>
                        {label}
                    </CreateDebateLink>
                )}
                <MobileMenu account={account}>
                    {onSearch && (
                        <DialogClose onClick={onSearch}>
                            Rechercher dans les débats
                        </DialogClose>
                    )}
                </MobileMenu>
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
