import { prisma } from "../../config/prisma.js";
import { ApiError } from "../../utils/apiError.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { notifyTaskAssigned, notifyTaskUpdated } from "../../utils/notify.js";

const getMembership = async (projectId, userId) => {
  const member = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } }
  });

  if (!member) {
    throw new ApiError(403, "You are not a member of this project", "FORBIDDEN");
  }

  return member;
};

const ensureAssigneeInProject = async (projectId, assigneeId) => {
  if (!assigneeId) return;

  const assigneeMembership = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: assigneeId } }
  });

  if (!assigneeMembership) {
    throw new ApiError(400, "Assignee is not a member of this project", "VALIDATION_ERROR");
  }
};

export const createTask = asyncHandler(async (req, res) => {
  const { projectId, title, description, dueDate, priority, assigneeId } = req.validated.body;

  await getMembership(projectId, req.user.id);
  await ensureAssigneeInProject(projectId, assigneeId);

  const task = await prisma.task.create({
    data: {
      projectId,
      title,
      description,
      dueDate: dueDate ? new Date(dueDate) : null,
      priority,
      assigneeId: assigneeId || null,
      createdById: req.user.id
    },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      project: { select: { id: true, name: true } }
    }
  });

  if (assigneeId && assigneeId !== req.user.id) {
    notifyTaskAssigned({
      assigneeId,
      taskTitle: title,
      taskId: task.id,
      projectId,
      assignedByName: req.user.name
    }).catch(() => {});
  }

  res.status(201).json({ success: true, data: task });
});

export const listTasks = asyncHandler(async (req, res) => {
  const {
    projectId,
    assigneeId,
    status,
    priority,
    dueBefore,
    dueAfter,
    search,
    sortBy = "updatedAt",
    order = "desc",
    page = 1,
    limit = 20
  } = req.validated.query;

  const memberProjects = await prisma.projectMember.findMany({
    where: { userId: req.user.id },
    select: { projectId: true }
  });

  const allowedProjectIds = memberProjects.map((item) => item.projectId);
  if (allowedProjectIds.length === 0) {
    res.status(200).json({ success: true, data: [], meta: { page, limit, total: 0 } });
    return;
  }

  if (projectId && !allowedProjectIds.includes(projectId)) {
    throw new ApiError(403, "You are not a member of this project", "FORBIDDEN");
  }

  const where = {
    projectId: projectId ? projectId : { in: allowedProjectIds },
    ...(assigneeId ? { assigneeId } : {}),
    ...(status ? { status } : {}),
    ...(priority ? { priority } : {}),
    ...(dueBefore || dueAfter
      ? {
          dueDate: {
            ...(dueBefore ? { lte: new Date(dueBefore) } : {}),
            ...(dueAfter ? { gte: new Date(dueAfter) } : {})
          }
        }
      : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } }
          ]
        }
      : {})
  };

  const [total, tasks] = await Promise.all([
    prisma.task.count({ where }),
    prisma.task.findMany({
      where,
      orderBy: { [sortBy]: order },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true } },
        _count: { select: { comments: true, attachments: true } }
      }
    })
  ]);

  res.status(200).json({
    success: true,
    data: tasks,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) }
  });
});

export const getTaskById = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;

  const task = await prisma.task.findUnique({
    where: { id },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true, email: true } },
      project: { select: { id: true, name: true } }
    }
  });

  if (!task) {
    throw new ApiError(404, "Task not found", "NOT_FOUND");
  }

  await getMembership(task.projectId, req.user.id);

  res.status(200).json({ success: true, data: task });
});

export const updateTask = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const data = req.validated.body;

  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, "Task not found", "NOT_FOUND");
  }

  const membership = await getMembership(existing.projectId, req.user.id);
  if (!["OWNER", "ADMIN"].includes(membership.role) && existing.createdById !== req.user.id) {
    throw new ApiError(403, "Not allowed to update this task", "FORBIDDEN");
  }

  if (data.assigneeId) {
    await ensureAssigneeInProject(existing.projectId, data.assigneeId);
  }

  const task = await prisma.task.update({
    where: { id },
    data: {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.description !== undefined ? { description: data.description || null } : {}),
      ...(data.dueDate !== undefined ? { dueDate: data.dueDate ? new Date(data.dueDate) : null } : {}),
      ...(data.priority !== undefined ? { priority: data.priority } : {}),
      ...(data.assigneeId !== undefined ? { assigneeId: data.assigneeId || null } : {})
    }
  });

  res.status(200).json({ success: true, data: task });
});

export const updateTaskStatus = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const { status } = req.validated.body;

  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, "Task not found", "NOT_FOUND");
  }

  await getMembership(existing.projectId, req.user.id);

  const task = await prisma.task.update({
    where: { id },
    data: { status }
  });

  res.status(200).json({ success: true, data: task });
});

export const assignTask = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const { assigneeId } = req.validated.body;

  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, "Task not found", "NOT_FOUND");
  }

  const membership = await getMembership(existing.projectId, req.user.id);
  if (!["OWNER", "ADMIN"].includes(membership.role) && existing.createdById !== req.user.id) {
    throw new ApiError(403, "Not allowed to assign this task", "FORBIDDEN");
  }

  await ensureAssigneeInProject(existing.projectId, assigneeId);

  const task = await prisma.task.update({
    where: { id },
    data: { assigneeId }
  });

  if (assigneeId && assigneeId !== req.user.id) {
    notifyTaskAssigned({
      assigneeId,
      taskTitle: existing.title,
      taskId: id,
      projectId: existing.projectId,
      assignedByName: req.user.name
    }).catch(() => {});
  }

  res.status(200).json({ success: true, data: task });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;

  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, "Task not found", "NOT_FOUND");
  }

  const membership = await getMembership(existing.projectId, req.user.id);
  if (!["OWNER", "ADMIN"].includes(membership.role) && existing.createdById !== req.user.id) {
    throw new ApiError(403, "Not allowed to delete this task", "FORBIDDEN");
  }

  await prisma.task.delete({ where: { id } });
  res.status(200).json({ success: true, message: "Task deleted" });
});
