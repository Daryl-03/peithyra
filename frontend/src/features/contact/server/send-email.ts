import "server-only";

import { createHash } from "node:crypto";
import { z } from "zod";
import { type ContactInput, reasons } from "../model/contact";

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
    if (!key || !from || !to) return "failed";
    if (!allow(email)) return "limited";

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
            subject: `[Peithyra] ${reasons[reason]}`,
            text: message,
        }),
        signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return "failed";
    const receipt = z
        .object({ id: z.string().min(1) })
        .safeParse(await response.json());
    return receipt.success ? "sent" : "failed";
}
