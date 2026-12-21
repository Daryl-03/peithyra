"use server";

import { z } from "zod";
import { readPublicFeed } from "@/features/debates/api/public-feed";
import { actionClient } from "@/lib/apis/safe-action";

export const loadDebatesPage = actionClient
    .inputSchema(z.object({ page: z.number().int().positive() }))
    .action(({ parsedInput }) => readPublicFeed(parsedInput.page));
