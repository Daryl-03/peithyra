import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";
import { isUuid } from "@/features/debates/model/feed";
import { Landing } from "@/features/home/components/landing";

export default async function Home({
    searchParams,
}: {
    searchParams: Promise<{
        debate?: string | string[];
    }>;
}) {
    const { debate } = await searchParams;
    if (typeof debate === "string" && isUuid(debate)) {
        redirect(`/agora?debate=${debate}`);
    }
    if (await getKindeServerSession().isAuthenticated()) redirect("/agora");
    return <Landing />;
}
