import {
    LoginLink,
    LogoutLink,
    RegisterLink,
} from "@kinde-oss/kinde-auth-nextjs/components";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { Plus } from "lucide-react";
import Link from "next/link";
import { NewDebateDialog } from "@/features/agora/components/new-debate-dialog";
import { HomeMenu } from "./home-menu";
import { HowItWorks } from "./how-it-works";

const LINK_CLASS =
    "rounded-md text-[15px] font-medium leading-[21px] text-ph-ink hover:text-ph-ink-soft focus-visible:outline-2 focus-visible:outline-ph-for";

const CTA_CLASS =
    "inline-flex h-[40px] flex-none items-center gap-1.5 rounded-[12px] bg-ph-ink px-4 text-[14px] font-semibold leading-[20px] text-ph-surface lg:h-[46px] lg:px-5 lg:text-[15px] lg:leading-[21px] focus-visible:outline-2 focus-visible:outline-ph-for";

function CtaLabel() {
    return (
        <>
            <Plus aria-hidden="true" className="h-[17px] w-[17px]" />
            <span className="hidden md:inline">Lancer un débat</span>
            <span className="md:hidden">Lancer</span>
        </>
    );
}

/**
 * En-tête du parcours accueil : logo, navigation visiteur/membre, appel à
 * l'action sombre et menu mobile. La boîte mesurée (`data-ui="header"`)
 * porte les cotes 1184×88 en bureau, 390×68 en téléphone.
 */
export async function HomeHeader() {
    const { isAuthenticated } = getKindeServerSession();
    const authenticated = await isAuthenticated();

    const sessionLink = authenticated ? (
        <LogoutLink className={LINK_CLASS}>Se déconnecter</LogoutLink>
    ) : (
        <LoginLink className={LINK_CLASS}>Se connecter</LoginLink>
    );

    return (
        // En-tête au-dessus du volet mobile « Les débats » (z-40) : les
        // références 03 et 07 le montrent visible par-dessus la liste.
        <header className="relative z-50 w-full">
            <div
                data-ui="header"
                className="mx-auto flex h-[68px] w-full items-center px-[18px] lg:h-[88px] lg:max-w-[1184px] lg:px-0"
            >
                <Link
                    href="/"
                    aria-label="Peithyra, accueil"
                    className="flex flex-none items-center"
                >
                    {/* biome-ignore lint/performance/noImgElement: SVG local statique (public/peithyra/) ; l'optimiseur next/image ne traite pas les SVG et la conversion modifierait la géométrie mesurée et validée aux étapes A–C (design/retour-ui/) */}
                    <img
                        src="/peithyra/peithyra-logo.svg"
                        alt="Peithyra"
                        className="h-[28px] w-auto lg:h-[40px]"
                    />
                </Link>
                <nav
                    aria-label="Principal"
                    className="ml-auto flex items-center gap-3 md:gap-8"
                >
                    <div className="hidden items-center gap-8 md:flex">
                        <HowItWorks />
                        {sessionLink}
                    </div>
                    {authenticated ? (
                        <NewDebateDialog
                            trigger={
                                <span className={CTA_CLASS}>
                                    <CtaLabel />
                                </span>
                            }
                        />
                    ) : (
                        <RegisterLink className={CTA_CLASS}>
                            <CtaLabel />
                        </RegisterLink>
                    )}
                    <HomeMenu links={sessionLink} />
                </nav>
            </div>
        </header>
    );
}
