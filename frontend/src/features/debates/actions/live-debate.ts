"use server";

import { z } from "zod";
import { actionClient } from "@/lib/apis/safe-action";
import * as api from "../api/api";
import { activeTurnSchema } from "../model/active-turn";
import { debateIdSchema } from "../model/debate-id";
import { reactionSchema } from "../model/reaction";

export const sendMessage = actionClient
    .inputSchema(
        z.object({
            debateId: debateIdSchema,
            content: z.string().trim().min(1).max(500),
        }),
    )
    .action(async ({ parsedInput: { debateId, content } }) => {
        await api.postMessage(debateId, content);
        return { success: true };
    });

export const endTurn = actionClient
    .inputSchema(
        activeTurnSchema
            .omit({ startedAt: true })
            .extend({ debateId: debateIdSchema }),
    )
    .action(async ({ parsedInput: { debateId, ...turn } }) => {
        await api.endTurn(debateId, turn);
        return { success: true };
    });

export const setReaction = actionClient
    .inputSchema(
        z.object({
            debateId: debateIdSchema,
            messageId: z.uuid(),
            type: reactionSchema.nullable(),
        }),
    )
    .action(async ({ parsedInput: { debateId, messageId, type } }) => {
        await api.setReaction(debateId, messageId, type);
        return { success: true };
    });
