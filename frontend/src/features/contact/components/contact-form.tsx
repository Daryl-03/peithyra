"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import { useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { sendContact } from "../actions/send-contact";
import { type ContactInput, contactSchema, reasons } from "../model/contact";

const items = Object.entries(reasons).map(([value, label]) => ({
    value,
    label,
}));
const labelStyle =
    "font-semibold text-[15px] leading-5.25 md:text-[15.5px] md:leading-5.5";
const controlStyle =
    "w-full rounded-[9px] bg-card px-3.75 text-base tracking-[-0.01em] shadow-none hover:border-separator md:text-base";

export function ContactForm({ onSent }: { onSent: (email: string) => void }) {
    const {
        register,
        handleSubmit,
        control,
        formState: { errors, isSubmitting },
    } = useForm<ContactInput>({
        resolver: zodResolver(contactSchema),
        defaultValues: { email: "", message: "", website: "" },
    });
    const [failure, setFailure] = useState<"failed" | "limited" | null>(null);
    const lastAttempt = useRef<{ payload: string; id: string } | null>(null);
    async function submit(input: ContactInput) {
        try {
            // Reuse the key if a response was lost and the visitor retries unchanged.
            const payload = JSON.stringify(input);
            if (lastAttempt.current?.payload !== payload)
                lastAttempt.current = { payload, id: crypto.randomUUID() };
            const result = await sendContact({
                ...input,
                requestId: lastAttempt.current.id,
            });
            if (result?.data?.status === "sent") onSent(input.email);
            else
                setFailure(
                    result?.data?.status === "limited" ? "limited" : "failed",
                );
        } catch {
            setFailure("failed");
        }
    }

    return (
        <form
            aria-label="Contacter Peithyra"
            noValidate
            onSubmit={handleSubmit(submit)}
            className="flex min-w-0 flex-col gap-4.5 md:gap-5.75 md:rounded-[23px] md:border md:bg-card md:p-[clamp(25px,2.77vw,38px)]"
        >
            <input
                hidden
                tabIndex={-1}
                autoComplete="off"
                {...register("website")}
            />
            <Field className="gap-1.75 md:gap-2">
                <FieldLabel htmlFor="reason" className={labelStyle}>
                    Motif
                </FieldLabel>
                <Controller
                    name="reason"
                    control={control}
                    render={({ field }) => (
                        <Select
                            items={items}
                            value={field.value ?? null}
                            onValueChange={field.onChange}
                            disabled={isSubmitting}
                        >
                            <SelectTrigger
                                id="reason"
                                ref={field.ref}
                                aria-required
                                aria-invalid={!!errors.reason}
                                aria-describedby={
                                    errors.reason ? "reason-error" : undefined
                                }
                                className={`${controlStyle} data-[size=default]:h-12 md:data-[size=default]:h-12.25 [&_svg]:text-foreground`}
                            >
                                <SelectValue placeholder="Choisis un motif" />
                            </SelectTrigger>
                            <SelectContent
                                alignItemWithTrigger={false}
                                sideOffset={6}
                                className="rounded-xl p-1.5"
                            >
                                {items.map(({ label, value }) => (
                                    <SelectItem
                                        key={value}
                                        className="min-h-11 cursor-pointer rounded-lg px-3 text-base"
                                        value={value}
                                    >
                                        {label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    )}
                />
                <FieldError id="reason-error">
                    {errors.reason?.message}
                </FieldError>
            </Field>
            <Field className="gap-1.75 md:gap-2">
                <FieldLabel htmlFor="email" className={labelStyle}>
                    Ton adresse e-mail
                </FieldLabel>
                <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    readOnly={isSubmitting}
                    placeholder="toi@exemple.fr"
                    className={`${controlStyle} md:h-12.25`}
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? "email-error" : undefined}
                    {...register("email")}
                />
                <FieldError id="email-error">
                    {errors.email?.message}
                </FieldError>
            </Field>
            <Field className="gap-1.75 md:gap-2">
                <FieldLabel htmlFor="message" className={labelStyle}>
                    Ton message
                </FieldLabel>
                <Textarea
                    id="message"
                    required
                    readOnly={isSubmitting}
                    placeholder="Que souhaites-tu nous dire ?"
                    className={`${controlStyle} h-29 resize-y py-3.25 leading-[1.45] md:h-40.5`}
                    aria-invalid={!!errors.message}
                    aria-describedby={
                        errors.message ? "message-error" : undefined
                    }
                    {...register("message")}
                />
                <FieldError id="message-error">
                    {errors.message?.message}
                </FieldError>
            </Field>
            {failure && (
                <div
                    role="alert"
                    className="-my-1 border-l-[3px] border-destructive pl-3.25 text-[14.5px] leading-[1.45] text-destructive"
                >
                    <strong className="mb-0.5 block text-foreground">
                        Ton message n’a pas pu être envoyé.
                    </strong>
                    {failure === "limited"
                        ? "Trop de tentatives. Ton texte est conservé. Réessaie dans dix minutes."
                        : "Ton texte est conservé. Réessaie dans un instant."}
                </div>
            )}
            <Button
                type="submit"
                disabled={isSubmitting}
                className="mt-1 h-12.5 w-full gap-2.75 rounded-[11px] text-base font-semibold tracking-[-0.015em] md:mt-0.75"
            >
                {isSubmitting
                    ? "Envoi…"
                    : failure
                      ? "Réessayer"
                      : "Envoyer le message"}
                <Send aria-hidden className="size-4.5" strokeWidth={1.75} />
            </Button>
        </form>
    );
}
