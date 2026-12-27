import { z } from "zod";

export const debateIdSchema = z.uuid().toLowerCase();
