import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";
import { isUuid } from "@/features/debates/model/feed";
import { Landing } from "@/features/home/components/landing";

export default async function Home({
    searchParams,
}: {
    searchParams: Promise<{
        debate?: string | string[];
        ui?: string | string[];
    }>;
}) {
    const { debate, ui } = await searchParams;
    const query = new URLSearchParams();
    // Preserve previously shared spectator links and the opt-in local preview.
    if (typeof debate === "string" && isUuid(debate))
        query.set("debate", debate);
    if (
        process.env.NODE_ENV === "development" &&
        process.env.PEITHYRA_UI_PREVIEW === "1" &&
        typeof ui === "string" &&
        ui
    )
        query.set("ui", ui);
    if (query.size) redirect(`/agora?${query}`);
    if (await getKindeServerSession().isAuthenticated()) redirect("/agora");
    return <Landing />;
}
