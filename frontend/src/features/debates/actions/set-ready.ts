"use server";

import type { InferSafeActionFnResult } from "next-safe-action";
import { z } from "zod";
import { actionClient } from "@/lib/apis/safe-action";
import { setReadyStatus } from "../api/api";

export type SetReadyActionResult = InferSafeActionFnResult<
    typeof setReadyAction
>;

export const setReadyAction = actionClient
    .inputSchema(z.object({ debateId: z.uuid(), ready: z.boolean() }))
    .action(async ({ parsedInput: { debateId, ready } }) => {
        await setReadyStatus(debateId, ready);
        return { success: true };
    });
