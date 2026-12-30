"use server";
import { getTranslations } from "next-intl/server";

import { z } from "zod";
import { actionClient } from "@/lib/apis/safe-action";
import { getContactSchema } from "../model/contact";
import { sendEmail } from "../server/send-email";

export const sendContact = actionClient
    .inputSchema(async () =>
        getContactSchema(await getTranslations()).extend({
            requestId: z.uuid(),
        }),
    )
    .action(async ({ parsedInput }) => ({
        status: await sendEmail(parsedInput),
    }));
