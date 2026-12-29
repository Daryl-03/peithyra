import { useTranslations } from "next-intl";
import { type Control, useController } from "react-hook-form";
import { FieldError, FieldLegend, FieldSet } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import type { CreateDebateInput } from "../../model/create-debate-schema";
import { DebateSide } from "../../model/debate-side";

export function DebateSideField({
    control,
    disabled,
}: {
    control: Control<CreateDebateInput>;
    disabled: boolean;
}) {
    const t = useTranslations();

    const {
        field,
        fieldState: { error },
    } = useController({ control, name: "side" });
    return (
        <FieldSet className="min-w-0 gap-2" disabled={disabled}>
            <FieldLegend className="mb-2 leading-5.25 font-semibold data-[variant=legend]:text-[15px]">
                {t("create.side")}
            </FieldLegend>
            <div className="grid grid-cols-2 gap-3.5">
                {[DebateSide.For, DebateSide.Against].map((side) => {
                    const isFor = side === DebateSide.For;
                    const selected = field.value === side;
                    return (
                        <label
                            key={side}
                            className={cn(
                                "flex h-12.5 cursor-pointer items-center gap-2.25 rounded-xl border bg-card px-4 text-base leading-5.5 font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring max-[370px]:px-3",
                                isFor
                                    ? "text-camp-for-foreground hover:border-camp-for-strong"
                                    : "text-camp-against-foreground hover:border-camp-against-strong",
                                selected &&
                                    (isFor
                                        ? "border-camp-for-strong bg-camp-for"
                                        : "border-camp-against-strong bg-camp-against"),
                            )}
                        >
                            <span
                                aria-hidden="true"
                                className={cn(
                                    "size-2.75 shrink-0",
                                    isFor
                                        ? "rounded-full bg-camp-for-strong"
                                        : "rounded-[2px] bg-camp-against-strong",
                                )}
                            />
                            {t(`side.${side}`)}
                            <input
                                type="radio"
                                name={field.name}
                                value={side}
                                checked={selected}
                                onChange={field.onChange}
                                onBlur={field.onBlur}
                                ref={selected ? field.ref : undefined}
                                aria-describedby={
                                    error ? "side-error" : undefined
                                }
                                className={cn(
                                    "ml-auto size-4.5 shrink-0 cursor-pointer appearance-none rounded-full border-[1.5px] border-border bg-clip-content p-0.75 checked:border-current forced-colors:appearance-auto",
                                    isFor
                                        ? "text-camp-for-strong checked:bg-camp-for-strong"
                                        : "text-camp-against-strong checked:bg-camp-against-strong",
                                )}
                            />
                        </label>
                    );
                })}
            </div>
            {error && <FieldError id="side-error" errors={[error]} />}
        </FieldSet>
    );
}
