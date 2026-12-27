"use server";

import { redirect } from "next/navigation";
import type { InferSafeActionFnResult } from "next-safe-action";
import { z } from "zod";
import { actionClient } from "@/lib/apis/safe-action";
import { leaveDebate as leaveDebateRequest } from "../api/api";
import { debateIdSchema } from "../model/debate-id";

export type LeaveDebateActionResult = InferSafeActionFnResult<
    typeof leaveDebate
>;

export const leaveDebate = actionClient
    .inputSchema(z.object({ debateId: debateIdSchema }))
    .action(async ({ parsedInput: { debateId } }) => {
        await leaveDebateRequest(debateId);
        redirect("/agora");
    });
