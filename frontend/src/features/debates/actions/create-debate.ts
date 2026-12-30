"use server";

import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import type { InferSafeActionFnResult } from "next-safe-action";
import { getPathname } from "@/i18n/navigation";
import { authedClient } from "@/lib/apis/safe-action";
import { createDebate as createDebateRequest } from "../api/api";
import { getCreateDebateFormSchema } from "../model/create-debate-schema";

export type CreateDebateActionResult = InferSafeActionFnResult<
    typeof createDebate
>;

export const createDebate = authedClient
    .inputSchema(async () => getCreateDebateFormSchema(await getTranslations()))
    .action(async ({ parsedInput }) => {
        const debate = await createDebateRequest(parsedInput);
        redirect(
            getPathname({
                href: `/debates/${debate.id}`,
                locale: await getLocale(),
            }),
        );
    });
