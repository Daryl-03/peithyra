import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
    const t = useTranslations();

    return (
        <div className="flex flex-col items-center gap-4 px-5 py-16 text-center">
            <p className="text-sm text-muted-foreground">404</p>
            <h1 className="text-2xl font-semibold">
                {t("errors.missingTitle")}
            </h1>
            <p className="text-muted-foreground">{t("errors.missingBody")}</p>
            <Link href="/agora" className={buttonVariants()}>
                {t("nav.backAgora")}
            </Link>
        </div>
    );
}
