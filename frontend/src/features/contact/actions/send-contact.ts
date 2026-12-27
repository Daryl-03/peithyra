"use server";

import { z } from "zod";
import { actionClient } from "@/lib/apis/safe-action";
import { contactSchema } from "../model/contact";
import { sendEmail } from "../server/send-email";

export const sendContact = actionClient
    .inputSchema(contactSchema.extend({ requestId: z.uuid() }))
    .action(async ({ parsedInput }) => ({
        status: await sendEmail(parsedInput),
    }));
