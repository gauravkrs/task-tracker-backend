import { z } from "zod";

export const taskCommentsSchema = z.object({
  params: z.object({ taskId: z.string().min(1) })
});

export const createCommentSchema = z.object({
  params: z.object({ taskId: z.string().min(1) }),
  body: z.object({
    body: z.string().min(1).max(2000)
  })
});

export const updateCommentSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    body: z.string().min(1).max(2000)
  })
});

export const commentIdSchema = z.object({
  params: z.object({ id: z.string().min(1) })
});
