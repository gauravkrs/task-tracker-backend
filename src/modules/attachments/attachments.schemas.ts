import { z } from "zod";

export const taskIdSchema = z.object({
  params: z.object({ taskId: z.string().min(1) })
});

export const attachmentIdSchema = z.object({
  params: z.object({ id: z.string().min(1) })
});
