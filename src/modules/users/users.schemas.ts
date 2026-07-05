import { z } from "zod";

export const updateMeSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(80).optional(),
    avatarUrl: z.string().url().optional().or(z.literal(""))
  })
});
