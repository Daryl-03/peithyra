"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useAction } from "next-safe-action/hooks";
import { useEffect, useMemo } from "react";
import { type Control, useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { useLanguageDraft } from "@/i18n/language-draft";
import { Link } from "@/i18n/navigation";
import { applyServerErrors } from "@/lib/forms/apply-server-errors";
import { cn } from "@/lib/utils";
import { createDebate } from "../../actions/create-debate";
import {
    type CreateDebateInput,
    defaultCreateDebateValues,
    getCreateDebateFormSchema,
} from "../../model/create-debate-schema";
import { DebateSide } from "../../model/debate-side";
import { consumeCreationIntent } from "./debate-creation-intent";
import { DebateFormatFields } from "./debate-format-fields";
import { DebatePreview } from "./debate-preview";
import { DebateSideField } from "./debate-side-field";

function MobileSummary({ control }: { control: Control<CreateDebateInput> }) {
    const t = useTranslations();

    const selected = useWatch({ control, name: "side" });
    const available =
        selected === DebateSide.For ? DebateSide.Against : DebateSide.For;
    return (
        <p className="text-sm leading-5 text-muted-foreground lg:hidden">
            {t("create.free", { side: t(`side.${available}`) })}
        </p>
    );
}

export function CreateDebateForm({ username }: { username: string }) {
    const t = useTranslations();

    const createDebateFormSchema = useMemo(
        () => getCreateDebateFormSchema(t),
        [t],
    );
    const textFields = [
        {
            name: "proposition",
            label: t("create.topic"),
            placeholder: t("create.topicHint"),
        },
        {
            name: "description",
            label: t("create.context"),
            placeholder: t("create.contextHint"),
        },
    ] as const;

    const {
        register,
        getValues,
        reset,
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

    useLanguageDraft(
        `create:${username}`,
        () => getValues(),
        (values) => reset(values),
    );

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
                t("errors.network"),
            ),
    });
    const pending = isSubmitting || isPending;
    async function publish(data: CreateDebateInput) {
        clearErrors("root");
        await executeAsync(data);
    }

    return (
        <div className="mx-auto grid max-w-161 items-start gap-7.5 lg:max-w-none lg:grid-cols-[minmax(0,644fr)_minmax(0,414fr)]">
            <form
                className="flex min-w-0 flex-col gap-5 bg-card md:rounded-[22px] md:border md:px-9.25 md:pt-7.75 md:pb-8.75 lg:gap-6.25"
                noValidate
                onSubmit={handleSubmit(publish)}
                aria-busy={pending}
            >
                <h1 className="text-[29px] leading-8.25 font-bold tracking-[-0.039em] lg:text-[36px] lg:leading-10.25">
                    {t("nav.start")}
                </h1>
                {textFields.map(({ name, label, placeholder }) => (
                    <Field
                        key={name}
                        data-invalid={!!errors[name]}
                        className="gap-2"
                    >
                        <FieldLabel
                            htmlFor={name}
                            className="text-[15px] leading-5.25 font-semibold"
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
                                "resize-y supports-[field-sizing:content]:resize-none rounded-xl px-4 py-2.75 text-[15px] leading-5.25 shadow-none md:text-base md:leading-5.75",
                                name === "proposition"
                                    ? "min-h-16.5 md:min-h-11.75"
                                    : "min-h-27 md:min-h-17.5",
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
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-muted pt-5 lg:pt-6.25">
                    <Link
                        href="/agora"
                        prefetch={false}
                        aria-disabled={pending}
                        onClick={(event) => {
                            if (pending) event.preventDefault();
                        }}
                        className="inline-flex min-h-10.5 items-center text-[15px] font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                    >
                        {t("common.cancel")}
                    </Link>
                    <Button
                        type="submit"
                        disabled={pending}
                        className="h-10.5 min-w-43 rounded-xl border-0 px-3 text-sm leading-5.25 font-semibold lg:h-11.5 lg:min-w-48.75 lg:px-4.5 lg:text-[15px]"
                    >
                        {pending ? t("create.publishing") : t("create.publish")}
                    </Button>
                </div>
            </form>
            <DebatePreview control={control} username={username} />
        </div>
    );
}
