import { z } from "zod";

const statusEnum = z.enum(["OPEN", "IN_PROGRESS", "COMPLETED"]);
const priorityEnum = z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]);

export const taskIdParamSchema = z.object({
  params: z.object({ id: z.string().min(1) })
});

export const createTaskSchema = z.object({
  body: z.object({
    projectId: z.string().min(1),
    title: z.string().min(2).max(200),
    description: z.string().max(3000).optional(),
    dueDate: z.string().datetime().optional(),
    priority: priorityEnum.optional(),
    assigneeId: z.string().min(1).optional()
  })
});

export const updateTaskSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    title: z.string().min(2).max(200).optional(),
    description: z.string().max(3000).optional().or(z.literal("")),
    dueDate: z.string().datetime().nullable().optional(),
    priority: priorityEnum.optional(),
    assigneeId: z.string().nullable().optional()
  })
});

export const updateStatusSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    status: statusEnum
  })
});

export const assignTaskSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    assigneeId: z.string().min(1)
  })
});

export const listTasksSchema = z.object({
  query: z.object({
    projectId: z.string().optional(),
    assigneeId: z.string().optional(),
    status: statusEnum.optional(),
    priority: priorityEnum.optional(),
    dueBefore: z.string().datetime().optional(),
    dueAfter: z.string().datetime().optional(),
    search: z.string().max(100).optional(),
    sortBy: z.enum(["createdAt", "updatedAt", "dueDate", "priority"]).optional(),
    order: z.enum(["asc", "desc"]).optional(),
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional()
  })
});
