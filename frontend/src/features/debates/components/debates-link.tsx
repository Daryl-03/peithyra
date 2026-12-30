import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export function DebatesLink({ className }: { className?: string }) {
    const t = useTranslations();

    return (
        <Link
            href="/agora"
            prefetch={false}
            className={cn(
                "inline-flex min-h-11.5 items-center gap-2 rounded-md text-[15px] leading-5.25 font-semibold hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring lg:mb-3 lg:min-h-10",
                className,
            )}
        >
            <Image
                className="monochrome-icon"
                src="/peithyra/icons/list.svg"
                alt=""
                width={18}
                height={18}
            />
            {t("nav.all")}
            <Image
                src="/peithyra/icons/down.svg"
                alt=""
                width={15}
                height={15}
                className="monochrome-icon ml-1"
            />
        </Link>
    );
}
