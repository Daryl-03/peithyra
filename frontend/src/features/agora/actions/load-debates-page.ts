"use server";

import { z } from "zod";
import { getDebatesPage } from "@/features/debates/api/api";
import { actionClient } from "@/lib/apis/safe-action";

export const loadDebatesPage = actionClient
    .inputSchema(z.object({ page: z.number().int().positive() }))
    .action(({ parsedInput }) => getDebatesPage(parsedInput.page));
