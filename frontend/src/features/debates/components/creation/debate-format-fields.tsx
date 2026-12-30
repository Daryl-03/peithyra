import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { type Control, useController } from "react-hook-form";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { useLanguageDraft } from "@/i18n/language-draft";
import type { CreateDebateInput } from "../../model/create-debate-schema";
import { responseTimeLabel } from "../../model/response-time";

function FormatField({
    name,
    label,
    control,
    disabled,
}: {
    name: "numberOfTurns" | "turnTimeLimitSeconds";
    label: string;
    control: Control<CreateDebateInput>;
    disabled: boolean;
}) {
    const t = useTranslations();

    const options = useMemo(
        () => ({
            numberOfTurns: Array.from({ length: 10 }, (_, i) => ({
                label: String(i + 1),
                value: String(i + 1),
            })),
            turnTimeLimitSeconds: [
                ...[60, 180, 600].map((seconds) => ({
                    label: responseTimeLabel(seconds, t),
                    value: String(seconds),
                })),
                { label: t("create.custom"), value: "custom" },
            ],
        }),
        [t],
    );

    const {
        field,
        fieldState: { error },
    } = useController({ name, control });
    const items = options[name];
    const [custom, setCustom] = useState(
        !items.some((item) => item.value === String(field.value)),
    );
    // A custom duration can also be equal to a preset or temporarily empty.
    useLanguageDraft(`format:${name}`, () => custom, setCustom);
    const errorId = error ? `${name}-error` : undefined;

    return (
        <Field className="min-w-0 gap-2" data-invalid={!!error}>
            <FieldLabel
                className="text-sm leading-5 font-semibold lg:text-[15px] lg:leading-5.25"
                htmlFor={name}
            >
                {label}
            </FieldLabel>
            <Select
                disabled={disabled}
                items={items}
                value={custom ? "custom" : String(field.value)}
                onValueChange={(value) => {
                    if (value === null) return;
                    setCustom(value === "custom");
                    if (value !== "custom") field.onChange(Number(value));
                }}
            >
                <SelectTrigger
                    id={name}
                    ref={custom ? undefined : field.ref}
                    onBlur={field.onBlur}
                    aria-invalid={!custom && !!error}
                    aria-describedby={custom ? undefined : errorId}
                    className="w-full rounded-xl bg-card px-4 text-base leading-5.5 font-medium shadow-none data-[size=default]:h-12 max-[370px]:px-2 [&_svg]:text-foreground"
                >
                    <SelectValue className="truncate" />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                    {items.map(({ label, value }) => (
                        <SelectItem key={value} value={value}>
                            {label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            {custom && (
                <>
                    <FieldLabel htmlFor="customSeconds">
                        {t("create.seconds")}
                    </FieldLabel>
                    <Input
                        {...field}
                        id="customSeconds"
                        className="rounded-xl shadow-none md:text-base"
                        type="number"
                        min={60}
                        max={600}
                        step={1}
                        required
                        readOnly={disabled}
                        aria-invalid={!!error}
                        aria-describedby={errorId}
                        value={Number.isNaN(field.value) ? "" : field.value}
                        onChange={(event) =>
                            field.onChange(event.target.valueAsNumber)
                        }
                    />
                </>
            )}
            {error && <FieldError id={errorId} errors={[error]} />}
        </Field>
    );
}

export function DebateFormatFields({
    control,
    disabled,
}: {
    control: Control<CreateDebateInput>;
    disabled: boolean;
}) {
    const t = useTranslations();

    return (
        <div className="grid min-w-0 grid-cols-2 items-start gap-3.5">
            <FormatField
                name="numberOfTurns"
                label={t("debate.rounds")}
                control={control}
                disabled={disabled}
            />
            <FormatField
                name="turnTimeLimitSeconds"
                label={t("debate.timeLimit")}
                control={control}
                disabled={disabled}
            />
        </div>
    );
}
