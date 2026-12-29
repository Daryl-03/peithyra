"use server";

import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import type { InferSafeActionFnResult } from "next-safe-action";
import { z } from "zod";
import { getPathname } from "@/i18n/navigation";
import { actionClient } from "@/lib/apis/safe-action";
import { joinDebate as joinDebateRequest } from "../api/api";
import { debateIdSchema } from "../model/debate-id";
import { DebateSide } from "../model/debate-side";

export type JoinDebateActionResult = InferSafeActionFnResult<typeof joinDebate>;

export const joinDebate = actionClient
    .inputSchema(
        z.object({
            debateId: debateIdSchema,
            side: z.enum(DebateSide),
        }),
    )
    .action(async ({ parsedInput: { debateId, side } }) => {
        await joinDebateRequest(debateId, side);
        redirect(
            getPathname({
                href: `/debates/${debateId}/live`,
                locale: await getLocale(),
            }),
        );
    });
