import { Header } from "@/components/layout/header";
import { AgoraSkeleton } from "@/features/agora/components/agora-skeleton";

export default function AgoraLoading() {
    return (
        <div className="flex min-h-dvh w-full flex-col bg-card tracking-[-0.006em] md:bg-background">
            <Header>
                <div
                    aria-hidden="true"
                    className="ml-auto flex items-center gap-8"
                >
                    <span className="hidden h-4 w-24 rounded bg-muted md:block" />
                    <span className="h-10 w-24 rounded-xl bg-muted md:w-44 lg:h-[46px]" />
                </div>
            </Header>
            <AgoraSkeleton />
        </div>
    );
}
