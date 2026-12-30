"use client";

import { Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { ContactForm } from "./contact-form";

const columns =
    "grid gap-x-[clamp(36px,8vw,115px)] md:grid-cols-[minmax(0,.86fr)_minmax(0,1fr)]";
const title =
    "font-heading font-extrabold tracking-[-0.039em] leading-[1.025] text-[clamp(33px,10.2vw,50px)] md:text-[clamp(43px,5.25vw,71px)] outline-none";
function Highlight({ children }: { children: React.ReactNode }) {
    return (
        <span className="relative inline-block whitespace-nowrap text-camp-for-strong">
            {children}
            <svg
                aria-hidden="true"
                viewBox="0 0 265 15"
                preserveAspectRatio="none"
                className="absolute left-[1%] -bottom-[.12em] h-[.18em] w-[98%] fill-camp-against-strong"
            >
                <path d="M1 11C47 2 153-2 226 3Q258 6 264 10C247 9 231 9 216 9Q105 6 0 15L5 12Z" />
            </svg>
        </span>
    );
}

function FAQ() {
    const t = useTranslations();

    const questions = [
        {
            question: t("contact.accountQuestion"),
            answer: t("contact.accountAnswer"),
        },
        {
            question: t("contact.historyQuestion"),
            answer: t("contact.historyAnswer"),
        },
    ];

    return (
        <section className={`${columns} border-t pt-6.5 pb-9 md:pb-16`}>
            <h2 className="font-heading text-[26px] font-extrabold tracking-[-0.036em] leading-[1.2] mb-2 md:pt-3 md:text-[clamp(27px,2.45vw,36px)]">
                {t("contact.faq")}
            </h2>
            <div>
                {questions.map(({ question, answer }) => (
                    <details key={question} className="group border-b">
                        <summary className="flex min-h-14.5 cursor-pointer list-none items-center justify-between gap-3 py-4 font-semibold leading-[1.3] tracking-[-0.015em] md:min-h-15.75 md:text-[17px] [&::-webkit-details-marker]:hidden">
                            {question}
                            <Plus
                                aria-hidden
                                className="size-4.75 shrink-0 group-open:hidden"
                            />
                            <Minus
                                aria-hidden
                                className="hidden size-4.75 shrink-0 group-open:block"
                            />
                        </summary>
                        <p className="pb-5 pr-5 text-[15px] leading-6 text-secondary-foreground md:text-base">
                            {answer}
                        </p>
                    </details>
                ))}
            </div>
        </section>
    );
}

export function Contact() {
    const t = useTranslations();

    const [sentTo, setSentTo] = useState<string | null>(null);
    const heading = useRef<HTMLHeadingElement>(null);
    const previous = useRef(sentTo);
    useEffect(() => {
        if (previous.current === sentTo) return;
        previous.current = sentTo;
        heading.current?.focus({ preventScroll: true });
        window.scrollTo({ top: 0 });
    }, [sentTo]);

    if (sentTo)
        return (
            <main className="flex flex-1 flex-col items-center justify-center px-5 pt-8 pb-[10dvh] text-center">
                <span
                    aria-hidden="true"
                    className="block aspect-[840/468] bg-contain bg-center bg-no-repeat bg-[url(/peithyra/received.webp)] dark:bg-[url(/peithyra/received-dark.webp)] mb-6.5 h-auto w-[clamp(220px,62vw,288px)] md:mb-10 md:w-[clamp(240px,27vw,380px)]"
                />
                <h1 className={title} ref={heading} tabIndex={-1}>
                    {t.rich("contact.sent", {
                        em: (chunks) => <Highlight>{chunks}</Highlight>,
                    })}
                </h1>
                <p className="mt-6 max-w-full text-balance leading-[1.5] md:mt-8 md:text-[19px]">
                    {t("contact.thanks")}
                    <br />
                    {t("contact.reply")}
                    <strong className="block wrap-anywhere font-semibold">
                        {sentTo}
                    </strong>
                </p>
                <Link
                    href="/"
                    className="mt-7.5 inline-flex min-h-12.5 items-center rounded-[11px] bg-primary px-6 font-semibold text-primary-foreground hover:bg-primary-hover md:mt-8.5"
                >
                    {t("nav.backHome")}
                </Link>
                <button
                    type="button"
                    className="mt-2.5 min-h-11 text-[15px] font-semibold text-accent-foreground hover:underline"
                    onClick={() => setSentTo(null)}
                >
                    {t("contact.writeAgain")}
                </button>
            </main>
        );

    return (
        <main className="mx-auto w-[min(90%,480px)] tracking-[-0.009em] md:w-[min(87.1%,1088px)]">
            <div
                className={`${columns} items-center gap-y-7.25 pt-5.5 pb-8.5 md:pt-[clamp(36px,6.9svh,90px)] md:pb-[clamp(50px,8.35svh,104px)]`}
            >
                <div className="flex flex-col max-md:items-center max-md:text-center">
                    <h1 className={title} ref={heading} tabIndex={-1}>
                        {t.rich("contact.title", {
                            em: (chunks) => <Highlight>{chunks}</Highlight>,
                        })}
                    </h1>
                    <p className="mt-4 max-w-[22em] font-[425] leading-[1.425] tracking-[-0.013em] text-balance md:mt-6.75 md:max-w-[21em] md:text-[clamp(17px,1.43vw,19px)] md:leading-[1.51] md:text-pretty">
                        {t("contact.intro")}
                    </p>
                    <span
                        aria-hidden="true"
                        className="block aspect-[1000/408] bg-contain bg-center bg-no-repeat bg-[url(/peithyra/contact.webp)] dark:bg-[url(/peithyra/contact-dark.webp)] order-first mb-4.75 h-auto w-[clamp(150px,50vw,226px)] md:order-last md:mt-[clamp(36px,6.5svh,62px)] md:mb-0 md:-ml-[1%] md:w-[97%]"
                    />
                </div>
                <ContactForm onSent={setSentTo} />
            </div>
            <FAQ />
        </main>
    );
}
