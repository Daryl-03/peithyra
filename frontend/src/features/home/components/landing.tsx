import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { DebateIllustration } from "@/components/debate-illustration";
import { Header } from "@/components/layout/header";
import { Scene } from "@/components/scene";
import { CreateDebateLink } from "@/features/debates/components/creation/debate-login-link";
import { Link } from "@/i18n/navigation";
import { FeaturedDebate } from "./featured-debate";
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
    const t = useTranslations();

    return (
        <section
            className="spot wrap"
            aria-label={t("home.featured")}
            aria-busy="true"
        >
            <Scene name="chercher" />
            <div className="feature flex flex-col gap-3" aria-hidden="true">
                <span className="h-4 w-2/5 max-w-44 rounded bg-muted" />
                <span className="h-5 w-11/12 max-w-lg rounded bg-muted md:h-7" />
                <span className="h-5 w-1/2 rounded bg-muted md:hidden" />
            </div>
            <span className="btn w-32 bg-muted md:w-36" aria-hidden="true" />
        </section>
    );
}

function AgoraLink() {
    const t = useTranslations();

    return (
        <Link className="btn primary" href="/agora">
            {t("home.enter")}
        </Link>
    );
}

export function Landing() {
    const t = useTranslations();

    return (
        <div className="min-h-dvh w-full">
            <Header
                variant="landing"
                authenticated={false}
                menu={
                    <>
                        <Link href="/agora">{t("nav.agora")}</Link>
                        <CreateDebateLink>{t("nav.start")}</CreateDebateLink>
                    </>
                }
            />

            <main className="landing">
                <section className="meeting wrap">
                    <div className="lead">
                        <h1>
                            {t.rich("home.headline", {
                                br: () => <br />,
                                em: (chunks) => (
                                    <em>
                                        {chunks}
                                        <Underline />
                                    </em>
                                ),
                            })}
                        </h1>
                        <p>
                            {t("home.pitch")} <br className="wide" />
                            {t("home.action")}
                        </p>
                        <div className="buttons">
                            <AgoraLink />
                            <CreateDebateLink className="text create">
                                <Plus className="icon" aria-hidden="true" />
                                {t("nav.start")}
                            </CreateDebateLink>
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
                                {t("home.yes")}
                            </text>
                        </svg>
                        <svg
                            aria-hidden="true"
                            className="bubble but"
                            viewBox="0 0 194 117"
                        >
                            <path d="M118 87C61 94 6 82 6 47 7 19 47 5 98 6c44 0 88 12 89 41 1 17-11 30-42 37 2 8 7 17 15 24-15-3-29-8-42-21Z" />
                            <text x="97" y="61" textAnchor="middle">
                                {t("home.but")}
                            </text>
                        </svg>
                        <DebateIllustration className="w-full" />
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
                    <h2 id="how-title">{t("home.how")}</h2>
                    <ul className="scenes">
                        <li>
                            <Scene name="ecrire" />
                            <div>
                                <h3>{t("home.choose")}</h3>
                                <p>{t("home.chooseBody")}</p>
                            </div>
                        </li>
                        <li>
                            <Scene name="attendre" />
                            <div>
                                <h3>{t("home.argue")}</h3>
                                <p>{t("home.argueBody")}</p>
                            </div>
                        </li>
                        <li>
                            <Scene name="chercher" />
                            <div>
                                <h3>{t("home.reflect")}</h3>
                                <p>{t("home.reflectBody")}</p>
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
                            {t.rich("home.invite", {
                                em: (chunks) => (
                                    <em>
                                        {chunks}
                                        <Underline />
                                    </em>
                                ),
                            })}
                        </h2>
                        <AgoraLink />
                    </div>
                </section>
            </main>
        </div>
    );
}
