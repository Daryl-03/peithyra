import { useState } from "react";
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
import type { CreateDebateInput } from "../../model/create-debate-schema";
import { responseTimeLabel } from "../../model/response-time";

const options = {
    numberOfTurns: Array.from({ length: 10 }, (_, i) => ({
        label: String(i + 1),
        value: String(i + 1),
    })),
    turnTimeLimitSeconds: [
        ...[60, 180, 600].map((seconds) => ({
            label: responseTimeLabel(seconds),
            value: String(seconds),
        })),
        { label: "Personnalisé", value: "custom" },
    ],
};

function FormatField({
    name,
    label,
    control,
    disabled,
}: {
    name: keyof typeof options;
    label: string;
    control: Control<CreateDebateInput>;
    disabled: boolean;
}) {
    const {
        field,
        fieldState: { error },
    } = useController({ name, control });
    const items = options[name];
    const [custom, setCustom] = useState(
        !items.some((item) => item.value === String(field.value)),
    );
    const errorId = error ? `${name}-error` : undefined;

    return (
        <Field className="min-w-0 gap-2" data-invalid={!!error}>
            <FieldLabel
                className="text-sm leading-5 font-semibold lg:text-[15px] lg:leading-[21px]"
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
                    className="w-full rounded-xl bg-card px-4 text-base leading-[22px] font-medium shadow-none data-[size=default]:h-12 max-[370px]:px-2 [&_svg]:text-foreground"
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
                        Durée en secondes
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
    return (
        <div className="grid min-w-0 grid-cols-2 items-start gap-3.5">
            <FormatField
                name="numberOfTurns"
                label="Nombre de tours"
                control={control}
                disabled={disabled}
            />
            <FormatField
                name="turnTimeLimitSeconds"
                label="Temps par réponse"
                control={control}
                disabled={disabled}
            />
        </div>
    );
}
