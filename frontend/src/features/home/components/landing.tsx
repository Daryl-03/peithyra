import { LoginLink } from "@kinde-oss/kinde-auth-nextjs/components";
import { Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { agoraUrl } from "@/features/agora/model/creation";
import { FeaturedDebate } from "./featured-debate";
import { Scene } from "./scene";
import "./landing.css";

function Underline() {
    return (
        <svg aria-hidden="true" viewBox="0 0 335 24" preserveAspectRatio="none">
            <path
                fill="currentColor"
                d="M3 15C68 4 146 -1 213 1q80 1 116 9l-8 .4 12 3.2-15-1 6 2c-50-3-93-5-134-4l-69 2q-49 2-114 11l4-3-9 1 5-4-7 1Z"
            />
        </svg>
    );
}

function FeaturedPlaceholder() {
    return (
        <section
            className="spot wrap"
            aria-label="Dans l’Agora"
            aria-busy="true"
        >
            <Scene name="chercher" />
            <div className="feature flex flex-col gap-3" aria-hidden="true">
                <span className="h-4 w-2/5 max-w-44 rounded bg-ph-line-soft" />
                <span className="h-5 w-11/12 max-w-lg rounded bg-ph-line-soft md:h-7" />
                <span className="h-5 w-1/2 rounded bg-ph-line-soft md:hidden" />
            </div>
            <span
                className="btn w-32 bg-ph-line-soft md:w-36"
                aria-hidden="true"
            />
        </section>
    );
}

function AgoraLink() {
    return (
        <Link className="btn primary" href="/agora">
            Entrer dans l’Agora
        </Link>
    );
}

export function Landing() {
    return (
        <div className="ph landing">
            <header className="wrap">
                <Link href="/" className="logo" aria-label="Peithyra, accueil">
                    <Image
                        src="/peithyra/peithyra-logo.svg"
                        alt="Peithyra"
                        width={367}
                        height={82}
                    />
                </Link>
                <nav aria-label="Navigation principale">
                    <LoginLink className="btn outlined signin">
                        Se connecter
                    </LoginLink>
                    <MobileMenu account={<LoginLink>Se connecter</LoginLink>}>
                        <Link href="/agora">L’Agora</Link>
                        <LoginLink postLoginRedirectURL={agoraUrl("1")}>
                            Lancer un débat
                        </LoginLink>
                    </MobileMenu>
                </nav>
            </header>
            <main>
                <section className="meeting wrap">
                    <div className="lead">
                        <h1>
                            Et si tu <br />
                            changeais <br />
                            <em>
                                d’avis ?
                                <Underline />
                            </em>
                        </h1>
                        <p>
                            Deux personnes débattent par écrit, en direct.{" "}
                            <br className="wide" />
                            Suis la discussion ou lance ton propre débat.
                        </p>
                        <div className="buttons">
                            <AgoraLink />
                            <LoginLink
                                className="text create"
                                postLoginRedirectURL={agoraUrl("1")}
                            >
                                <Plus className="icon" aria-hidden="true" />
                                Lancer un débat
                            </LoginLink>
                        </div>
                    </div>
                    <div className="duo" aria-hidden="true">
                        <svg
                            aria-hidden="true"
                            className="bubble yes"
                            viewBox="0 0 158 109"
                        >
                            <path d="M54 82C23 77 5 64 6 44 6 15 46 5 82 6c38 1 70 14 69 40 0 24-32 36-67 38-4 8-17 16-32 19 8-10 10-15 10-20Z" />
                            <text x="78" y="58" textAnchor="middle">
                                Oui !
                            </text>
                        </svg>
                        <svg
                            aria-hidden="true"
                            className="bubble but"
                            viewBox="0 0 194 117"
                        >
                            <path d="M118 87C61 94 6 82 6 47 7 19 47 5 98 6c44 0 88 12 89 41 1 17-11 30-42 37 2 8 7 17 15 24-15-3-29-8-42-21Z" />
                            <text x="97" y="61" textAnchor="middle">
                                Mais…
                            </text>
                        </svg>
                        <Image
                            alt=""
                            width={1672}
                            height={941}
                            src="/peithyra/replique.webp"
                            unoptimized
                            preload
                        />
                    </div>
                </section>
                <Suspense fallback={<FeaturedPlaceholder />}>
                    <FeaturedDebate />
                </Suspense>
                <section
                    id="comment-ca-marche"
                    className="explanation wrap"
                    aria-labelledby="how-title"
                >
                    <h2 id="how-title">Comment ça marche ?</h2>
                    <ul className="scenes">
                        <li>
                            <Scene name="ecrire" />
                            <div>
                                <h3>Choisis ton camp</h3>
                                <p>
                                    Lance un débat ou rejoins quelqu’un qui ne
                                    partage pas ton avis.
                                </p>
                            </div>
                        </li>
                        <li>
                            <Scene name="attendre" />
                            <div>
                                <h3>Défends ton point de vue</h3>
                                <p>
                                    Chacun écrit à son tour, avec un temps
                                    limité pour répondre.
                                </p>
                            </div>
                        </li>
                        <li>
                            <Scene name="chercher" />
                            <div>
                                <h3>Fais-toi ton avis</h3>
                                <p>
                                    Tu préfères lire ? Note ton avis avant le
                                    débat et vois s’il évolue.
                                </p>
                            </div>
                        </li>
                    </ul>
                </section>
                <section
                    className="invitation wrap"
                    aria-labelledby="invite-title"
                >
                    <Scene name="rire" />
                    <div>
                        <h2 id="invite-title">
                            Alors, on{" "}
                            <em>
                                débat ?
                                <Underline />
                            </em>
                        </h2>
                        <AgoraLink />
                    </div>
                </section>
            </main>
        </div>
    );
}
