import { Eye, Plus } from "lucide-react";
import Link from "next/link";
import { Scene } from "@/components/scene";
import { getDebatesPage } from "@/features/debates/api/api";
import { CreateDebateLink } from "@/features/debates/components/creation/debate-login-link";
import { hasFreeSeat, selectDebate } from "@/features/debates/model/feed";

const SUGGESTED_TOPIC = "Les musées devraient être gratuits.";

export async function FeaturedDebate() {
    const sample = await getDebatesPage().catch(() => null);
    const debate = sample && selectDebate(sample.feed, null);
    if (!debate) {
        return (
            <section className="spot wrap" aria-label="Dans l’Agora">
                <Scene name="ecrire" />
                <div className="feature">
                    <p className="metadata">
                        <span className="status">
                            {sample
                                ? "Une idée pour commencer"
                                : "L’Agora est momentanément indisponible"}
                        </span>
                    </p>
                    <h2>
                        {sample
                            ? SUGGESTED_TOPIC
                            : "Les débats n’ont pas pu être chargés."}
                    </h2>
                </div>
                {sample ? (
                    <CreateDebateLink
                        className="btn outlined"
                        proposition={SUGGESTED_TOPIC}
                    >
                        <Plus className="icon" aria-hidden="true" />
                        Lancer ce débat
                    </CreateDebateLink>
                ) : (
                    <Link className="btn outlined" href="/agora">
                        Réessayer dans l’Agora
                    </Link>
                )}
            </section>
        );
    }
    const live = debate.status === "ONGOING";
    const open = hasFreeSeat(debate);
    const preparing = debate.status === "WAITING_FOR_READY";
    const status = live
        ? "En direct"
        : open
          ? "Place libre"
          : preparing
            ? "En préparation"
            : "Débat terminé";
    const [first] = debate.participants;
    const byline = open
        ? `${first.username} est ${first.side === "FOR" ? "pour" : "contre"}`
        : debate.participants.map((p) => p.username).join(" et ");
    const joinLabel =
        open && first.username.length <= 15
            ? `Rejoindre ${first.username}`
            : "Rejoindre";
    const id = encodeURIComponent(debate.id);
    return (
        <section className="spot wrap" aria-label="Dans l’Agora">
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
                {live ? "Regarder" : open ? joinLabel : "Voir le débat"}
            </Link>
        </section>
    );
}
