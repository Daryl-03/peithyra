import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";
import { debateIdSchema } from "@/features/debates/model/debate-id";
import { Landing } from "@/features/home/components/landing";

export default async function Home({
    searchParams,
}: {
    searchParams: Promise<{
        debate?: string | string[];
    }>;
}) {
    const id = debateIdSchema.safeParse((await searchParams).debate);
    if (id.success) redirect(`/agora?debate=${id.data}`);
    if (await getKindeServerSession().isAuthenticated()) redirect("/agora");
    return <Landing />;
}
