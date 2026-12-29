import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { debateIdSchema } from "@/features/debates/model/debate-id";
import { Landing } from "@/features/home/components/landing";
import { pageMetadata } from "@/i18n/metadata";
import { getPathname } from "@/i18n/navigation";

export default async function Home({
    searchParams,
}: {
    searchParams: Promise<{
        debate?: string | string[];
    }>;
}) {
    const id = debateIdSchema.safeParse((await searchParams).debate);
    if (id.success)
        redirect(
            getPathname({
                href: `/agora?debate=${id.data}`,
                locale: await getLocale(),
            }),
        );
    if (await getKindeServerSession().isAuthenticated())
        redirect(getPathname({ href: "/agora", locale: await getLocale() }));
    return <Landing />;
}

export function generateMetadata() {
    return pageMetadata("home");
}
