import { Eye, Plus } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Scene } from "@/components/scene";
import { getDebatesPage } from "@/features/debates/api/api";
import { CreateDebateLink } from "@/features/debates/components/creation/debate-login-link";
import { hasFreeSeat, selectDebate } from "@/features/debates/model/feed";
import { Link } from "@/i18n/navigation";

export async function FeaturedDebate() {
    const t = await getTranslations();

    const sample = await getDebatesPage().catch(() => null);
    const debate = sample && selectDebate(sample.feed, null);
    if (!debate) {
        return (
            <section className="spot wrap" aria-label={t("home.featured")}>
                <Scene name="ecrire" />
                <div className="feature">
                    <p className="metadata">
                        <span className="status">
                            {sample
                                ? t("home.suggestion")
                                : t("home.unavailable")}
                        </span>
                    </p>
                    <h2>{sample ? t("home.example") : t("home.failed")}</h2>
                </div>
                {sample ? (
                    <CreateDebateLink
                        className="btn outlined"
                        proposition={t("home.example")}
                    >
                        <Plus className="icon" aria-hidden="true" />
                        {t("home.start")}
                    </CreateDebateLink>
                ) : (
                    <Link className="btn outlined" href="/agora">
                        {t("home.retry")}
                    </Link>
                )}
            </section>
        );
    }
    const live = debate.status === "ONGOING";
    const open = hasFreeSeat(debate);
    const preparing = debate.status === "WAITING_FOR_READY";
    const status = live
        ? t("agora.tabs.live")
        : open
          ? t("debate.free")
          : preparing
            ? t("debate.preparing")
            : t("debate.finished");
    const [first, second] = debate.participants;
    const byline = open
        ? t("debate.stance", { name: first.username, side: first.side })
        : first && second
          ? t("home.participants", {
                first: first.username,
                second: second.username,
            })
          : first?.username;
    const joinLabel =
        open && first.username.length <= 15
            ? t("home.joinName", { name: first.username })
            : t("home.join");
    const id = encodeURIComponent(debate.id);
    return (
        <section className="spot wrap" aria-label={t("home.featured")}>
            <Scene
                name={
                    live ? "chercher" : open || preparing ? "attendre" : "rire"
                }
            />
            <div className="feature">
                <p className="metadata">
                    <span className={live ? "status live" : "status"}>
                        {status}
                    </span>
                    {byline && (
                        <>
                            <span className="sep" aria-hidden="true" />
                            <span>{byline}</span>
                        </>
                    )}
                </p>
                <h2>{debate.proposition}</h2>
            </div>
            <Link
                className="btn outlined"
                href={open ? `/debates/${id}` : `/agora?debate=${id}`}
                prefetch={open ? false : null}
            >
                {live && <Eye className="icon" aria-hidden="true" />}
                {live ? t("home.watch") : open ? joinLabel : t("home.view")}
            </Link>
        </section>
    );
}
