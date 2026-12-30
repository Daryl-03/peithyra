import { useTranslations } from "next-intl";
import { useAction } from "next-safe-action/hooks";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { leaveDebate } from "../../actions/leave-debate";

export function LeaveDebateDialog({
    debateId,
    creator,
    disabled,
}: {
    debateId: string;
    creator: boolean;
    disabled: boolean;
}) {
    const t = useTranslations();

    const { execute, isPending, result, reset } = useAction(leaveDebate);
    return (
        <Dialog
            onOpenChange={(open) => {
                if (open) reset();
            }}
        >
            <DialogTrigger
                disabled={disabled || isPending}
                className="-my-2.75 min-h-11 rounded-lg px-3 text-[15px] leading-5.25 font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
            >
                {t("room.leaveDebate")}
            </DialogTrigger>
            <DialogContent
                showCloseButton={false}
                className="max-w-[calc(100%-36px)] gap-4 rounded-[22px] p-6 sm:max-w-102.5"
            >
                <DialogTitle className="font-heading text-2xl font-bold tracking-tight">
                    {creator
                        ? t("room.cancelQuestion")
                        : t("room.leaveQuestion")}
                </DialogTitle>
                <DialogDescription className="text-base">
                    {creator ? t("room.cancelHint") : t("room.leaveHint")}
                </DialogDescription>
                {(result.serverError || result.validationErrors) && (
                    <p role="alert" className="text-sm text-destructive">
                        {result.serverError ?? t("room.leaveError")}
                    </p>
                )}
                <div className="mt-1 flex flex-wrap justify-end gap-3">
                    <DialogClose
                        disabled={isPending}
                        render={
                            <Button
                                type="button"
                                className="h-11 rounded-xl px-4"
                                variant="outline"
                            />
                        }
                    >
                        {t("room.stay")}
                    </DialogClose>
                    <Button
                        disabled={isPending}
                        type="button"
                        className="h-11 rounded-xl bg-destructive px-4 text-destructive-foreground hover:bg-destructive/90"
                        onClick={() => execute({ debateId })}
                    >
                        {isPending
                            ? t("room.leaving")
                            : creator
                              ? t("room.cancel")
                              : t("room.leave")}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
