"use server";

import { redirect } from "next/navigation";
import type { InferSafeActionFnResult } from "next-safe-action";
import { authedClient } from "@/lib/apis/safe-action";
import { createDebate as createDebateRequest } from "../api/api";
import { createDebateFormSchema } from "../model/create-debate-schema";

export type CreateDebateActionResult = InferSafeActionFnResult<
    typeof createDebate
>;

export const createDebate = authedClient
    .inputSchema(createDebateFormSchema)
    .action(async ({ parsedInput }) => {
        const debate = await createDebateRequest(parsedInput);
        redirect(`/debates/${debate.id}`);
    });
