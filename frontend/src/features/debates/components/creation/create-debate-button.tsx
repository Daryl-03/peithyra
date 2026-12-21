import { Plus } from "lucide-react";
import { CreateDebateDialog } from "./create-debate-dialog";
import { CreateDebateLink } from "./debate-login-link";

const actionClass =
    "inline-flex h-[40px] flex-none items-center gap-1.5 rounded-[12px] bg-primary px-4 text-[14px] font-semibold leading-[20px] text-primary-foreground lg:h-[46px] lg:px-5 lg:text-[15px] lg:leading-[21px] hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-ring";

export function CreateDebateButton({
    authenticated,
}: {
    authenticated: boolean;
}) {
    const label = (
        <>
            <Plus aria-hidden="true" size={17} />
            <span className="hidden md:inline">Lancer un débat</span>
            <span className="md:hidden">Lancer</span>
        </>
    );
    return authenticated ? (
        <CreateDebateDialog
            trigger={
                <button type="button" className={actionClass}>
                    {label}
                </button>
            }
        />
    ) : (
        <CreateDebateLink className={actionClass}>{label}</CreateDebateLink>
    );
}
