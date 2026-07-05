import { z } from "zod";

export const projectIdParamSchema = z.object({
  params: z.object({ id: z.string().min(1) })
});

export const createProjectSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(100),
    description: z.string().max(1000).optional()
  })
});

export const updateProjectSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    name: z.string().min(2).max(100).optional(),
    description: z.string().max(1000).optional().or(z.literal(""))
  })
});

export const inviteSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    email: z.string().email(),
    expiresInDays: z.number().int().min(1).max(30).optional()
  })
});

export const acceptInviteSchema = z.object({
  params: z.object({ token: z.string().min(10) })
});

export const updateMemberRoleSchema = z.object({
  params: z.object({
    id: z.string().min(1),
    userId: z.string().min(1)
  }),
  body: z.object({
    role: z.enum(["ADMIN", "MEMBER"])
  })
});
