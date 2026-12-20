import { AgoraHeaderFrame } from "@/features/agora/components/agora-header";
import { AgoraSkeleton } from "@/features/agora/components/agora-skeleton";

export default function AgoraLoading() {
    return (
        <div className="ph flex min-h-dvh w-full flex-col">
            <AgoraHeaderFrame>
                <div
                    aria-hidden="true"
                    className="ml-auto flex items-center gap-8"
                >
                    <span className="hidden h-4 w-24 rounded bg-ph-line-soft md:block" />
                    <span className="h-10 w-24 rounded-xl bg-ph-line-soft md:w-44 lg:h-[46px]" />
                </div>
            </AgoraHeaderFrame>
            <AgoraSkeleton />
        </div>
    );
}
