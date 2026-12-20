"use server";

import { z } from "zod";
import { actionClient } from "@/lib/apis/safe-action";
import type { HomeDebate } from "../model/types";
import { fetchDebatesPage, summaryToHomeDebate } from "../server/live-source";

export type LoadDebatesPageResult =
    | {
          status: "ok";
          debates: HomeDebate[];
          page: number;
          totalPages: number;
      }
    | { status: "error" };

/**
 * « Charger la suite » (mode réel) : une page de la liste publique par appel.
 * Un échec ne franchit jamais la frontière comme exception — la liste reste
 * ce qu'elle est et l'utilisateur décide de réessayer, jamais de boucle.
 */
export const loadDebatesPage = actionClient
    .inputSchema(z.object({ page: z.number().int().min(0) }))
    .action(
        async ({ parsedInput: { page } }): Promise<LoadDebatesPageResult> => {
            try {
                const data = await fetchDebatesPage(page);
                return {
                    status: "ok",
                    debates: data.content.map(summaryToHomeDebate),
                    page,
                    totalPages: data.totalPages,
                };
            } catch {
                return { status: "error" };
            }
        },
    );
