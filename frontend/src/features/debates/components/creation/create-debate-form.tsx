"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useAction } from "next-safe-action/hooks";
import { useEffect } from "react";
import { type Control, useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { applyServerErrors } from "@/lib/forms/apply-server-errors";
import { cn } from "@/lib/utils";
import { createDebate } from "../../actions/create-debate";
import {
    type CreateDebateInput,
    createDebateFormSchema,
    defaultCreateDebateValues,
} from "../../model/create-debate-schema";
import { DebateSide, sideLabels } from "../../model/debate-side";
import { consumeCreationIntent } from "./debate-creation-intent";
import { DebateFormatFields } from "./debate-format-fields";
import { DebatePreview } from "./debate-preview";
import { DebateSideField } from "./debate-side-field";

function MobileSummary({ control }: { control: Control<CreateDebateInput> }) {
    const selected = useWatch({ control, name: "side" });
    const available =
        selected === DebateSide.For ? DebateSide.Against : DebateSide.For;
    return (
        <p className="text-sm leading-5 text-muted-foreground lg:hidden">
            La place « {sideLabels[available]} » sera ouverte. Le débat
            commencera quand vous serez tous les deux prêts.
        </p>
    );
}

const textFields = [
    {
        name: "proposition",
        label: "Proposition",
        placeholder: "L’idée que tu veux mettre en débat.",
    },
    {
        name: "description",
        label: "Contexte",
        placeholder: "Explique en quelques phrases ce qui fait débat.",
    },
] as const;

export function CreateDebateForm({ username }: { username: string }) {
    const {
        register,
        control,
        handleSubmit,
        setValue,
        setError,
        clearErrors,
        formState: { errors, isSubmitting },
    } = useForm<CreateDebateInput>({
        resolver: zodResolver(createDebateFormSchema),
        defaultValues: defaultCreateDebateValues,
        mode: "onBlur",
    });

    useEffect(() => {
        const intent = consumeCreationIntent();
        if (intent?.proposition) setValue("proposition", intent.proposition);
    }, [setValue]);

    const { executeAsync, isPending } = useAction(createDebate, {
        onError: ({ error }) =>
            applyServerErrors(
                setError,
                createDebateFormSchema.keyof().options,
                error,
            ),
    });
    const pending = isSubmitting || isPending;
    async function publish(data: CreateDebateInput) {
        clearErrors("root");
        await executeAsync(data);
    }

    return (
        <div className="mx-auto grid max-w-[644px] items-start gap-[30px] lg:max-w-none lg:grid-cols-[minmax(0,644fr)_minmax(0,414fr)]">
            <form
                className="flex min-w-0 flex-col gap-5 bg-card md:rounded-[22px] md:border md:px-[37px] md:pt-[31px] md:pb-[35px] lg:gap-[25px]"
                noValidate
                onSubmit={handleSubmit(publish)}
                aria-busy={pending}
            >
                <h1 className="text-[29px] leading-[33px] font-bold tracking-[-0.039em] lg:text-[36px] lg:leading-[41px]">
                    Lancer un débat
                </h1>
                {textFields.map(({ name, label, placeholder }) => (
                    <Field
                        key={name}
                        data-invalid={!!errors[name]}
                        className="gap-2"
                    >
                        <FieldLabel
                            htmlFor={name}
                            className="text-[15px] leading-[21px] font-semibold"
                        >
                            {label}
                        </FieldLabel>
                        <Textarea
                            {...register(name)}
                            id={name}
                            placeholder={placeholder}
                            rows={name === "proposition" ? 1 : 2}
                            readOnly={pending}
                            required
                            maxLength={
                                createDebateFormSchema.shape[name].maxLength ??
                                undefined
                            }
                            aria-invalid={!!errors[name]}
                            aria-describedby={
                                errors[name] ? `${name}-error` : undefined
                            }
                            className={cn(
                                "resize-y supports-[field-sizing:content]:resize-none rounded-xl px-4 py-[11px] text-[15px] leading-[21px] shadow-none md:text-base md:leading-[23px]",
                                name === "proposition"
                                    ? "min-h-[66px] md:min-h-[47px]"
                                    : "min-h-[108px] md:min-h-[70px]",
                            )}
                        />
                        {errors[name] && (
                            <FieldError
                                id={`${name}-error`}
                                errors={[errors[name]]}
                            />
                        )}
                    </Field>
                ))}
                <DebateSideField control={control} disabled={pending} />
                <DebateFormatFields control={control} disabled={pending} />
                <MobileSummary control={control} />
                {errors.root?.server && (
                    <FieldError errors={[errors.root.server]} />
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-muted pt-5 lg:pt-[25px]">
                    <Link
                        href="/agora"
                        prefetch={false}
                        aria-disabled={pending}
                        onClick={(event) => {
                            if (pending) event.preventDefault();
                        }}
                        className="inline-flex min-h-[42px] items-center text-[15px] font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                    >
                        Annuler
                    </Link>
                    <Button
                        type="submit"
                        disabled={pending}
                        className="h-[42px] min-w-[172px] rounded-xl border-0 px-3 text-sm leading-[21px] font-semibold lg:h-[46px] lg:min-w-[195px] lg:px-[18px] lg:text-[15px]"
                    >
                        {pending ? "Publication…" : "Publier la proposition"}
                    </Button>
                </div>
            </form>
            <DebatePreview control={control} username={username} />
        </div>
    );
}
