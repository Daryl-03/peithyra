import "server-only";

import { createHash } from "node:crypto";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { ApiError, DEFAULT_API_ERROR_MESSAGE } from "@/lib/apis/api-error";
import { failureType } from "@/lib/apis/diagnostics";
import type { ContactInput } from "../model/contact";

// Bound both memory and outbound mail per process, without keeping email addresses.
const attempts: { sender: string; at: number }[] = [];
function allow(email: string) {
    const now = Date.now();
    const sender = createHash("sha256")
        .update(email.toLowerCase())
        .digest("hex");
    while (attempts.length && attempts[0].at <= now - 600_000) attempts.shift();
    if (
        attempts.length >= 30 ||
        attempts.filter((item) => item.sender === sender).length >= 3
    )
        return false;
    attempts.push({ sender, at: now });
    return true;
}

export async function sendEmail({
    email,
    reason,
    message,
    requestId,
}: ContactInput & { requestId: string }) {
    const key = process.env.RESEND_API_KEY?.trim();
    const from = z.email().safeParse(process.env.CONTACT_FROM_EMAIL).data;
    const to = z.email().safeParse(process.env.CONTACT_TO_EMAIL).data;
    if (!key || !from || !to) {
        console.error("contact.invalid_config", {
            requestId,
            keyMissing: !key,
            fromInvalid: !from,
            toInvalid: !to,
        });
        return "failed";
    }
    if (!allow(email)) {
        console.warn("contact.rate_limited", { requestId });
        return "limited";
    }

    const translateReason = await getTranslations("contact.reasons");
    const signal = AbortSignal.timeout(10000);
    try {
        const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${key}`,
                "Content-Type": "application/json",
                "Idempotency-Key": `peithyra-contact/${requestId}`,
            },
            body: JSON.stringify({
                from,
                to: [to],
                reply_to: email,
                subject: `[Peithyra] ${translateReason(reason)}`,
                text: message,
            }),
            signal,
        });
        if (!response.ok) {
            console.error("contact.send_failed", {
                requestId,
                provider: "resend",
                status: response.status,
            });
            return "failed";
        }
        const receipt = z
            .object({ id: z.string().min(1) })
            .safeParse(await response.json());
        if (!receipt.success) {
            console.error("contact.invalid_receipt", { requestId });
            return "failed";
        }
        console.info("contact.accepted", { requestId, provider: "resend" });
        return "sent";
    } catch (error) {
        const reason =
            signal.aborted || failureType(error) === "TimeoutError"
                ? "timeout"
                : error instanceof SyntaxError
                  ? "invalid_receipt"
                  : "network";
        console.error("contact.send_failed", {
            requestId,
            provider: "resend",
            reason,
        });
        throw new ApiError(
            "CONTACT_SEND_FAILED",
            DEFAULT_API_ERROR_MESSAGE,
            502,
            { requestId },
        );
    }
}
