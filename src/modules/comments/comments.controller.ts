import { prisma } from "../../config/prisma.js";
import { ApiError } from "../../utils/apiError.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { notifyCommentAdded } from "../../utils/notify.js";

const getTaskWithMembership = async (taskId, userId) => {
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) {
    throw new ApiError(404, "Task not found", "NOT_FOUND");
  }

  const membership = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId: task.projectId, userId } }
  });

  if (!membership) {
    throw new ApiError(403, "You are not a member of this project", "FORBIDDEN");
  }

  return { task, membership };
};

export const createComment = asyncHandler(async (req, res) => {
  const { taskId } = req.validated.params;
  const { body } = req.validated.body;

  await getTaskWithMembership(taskId, req.user.id);

  const comment = await prisma.comment.create({
    data: {
      taskId,
      authorId: req.user.id,
      body
    },
    include: {
      author: { select: { id: true, name: true, email: true } }
    }
  });

  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { title: true, assigneeId: true, createdById: true, projectId: true }
  });

  if (task) {
    const notifiedUserIds = new Set<string>();
    if (task.assigneeId && task.assigneeId !== req.user.id) notifiedUserIds.add(task.assigneeId);
    if (task.createdById && task.createdById !== req.user.id) notifiedUserIds.add(task.createdById);

    for (const userId of notifiedUserIds) {
      notifyCommentAdded({
        userId,
        taskTitle: task.title,
        taskId,
        projectId: task.projectId,
        commenterName: req.user.name
      }).catch(() => {});
    }
  }

  res.status(201).json({ success: true, data: comment });
});

export const listTaskComments = asyncHandler(async (req, res) => {
  const { taskId } = req.validated.params;
  await getTaskWithMembership(taskId, req.user.id);

  const comments = await prisma.comment.findMany({
    where: { taskId },
    include: {
      author: { select: { id: true, name: true, email: true, avatarUrl: true } }
    },
    orderBy: { createdAt: "asc" }
  });

  res.status(200).json({ success: true, data: comments });
});

export const updateComment = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const { body } = req.validated.body;

  const comment = await prisma.comment.findUnique({
    where: { id },
    include: { task: true }
  });

  if (!comment) {
    throw new ApiError(404, "Comment not found", "NOT_FOUND");
  }

  const membership = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId: comment.task.projectId, userId: req.user.id } }
  });

  if (!membership) {
    throw new ApiError(403, "You are not a member of this project", "FORBIDDEN");
  }

  const canManage = ["OWNER", "ADMIN"].includes(membership.role);
  if (!canManage && comment.authorId !== req.user.id) {
    throw new ApiError(403, "Not allowed to edit this comment", "FORBIDDEN");
  }

  const updated = await prisma.comment.update({ where: { id }, data: { body } });
  res.status(200).json({ success: true, data: updated });
});

export const deleteComment = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;

  const comment = await prisma.comment.findUnique({
    where: { id },
    include: { task: true }
  });

  if (!comment) {
    throw new ApiError(404, "Comment not found", "NOT_FOUND");
  }

  const membership = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId: comment.task.projectId, userId: req.user.id } }
  });

  if (!membership) {
    throw new ApiError(403, "You are not a member of this project", "FORBIDDEN");
  }

  const canManage = ["OWNER", "ADMIN"].includes(membership.role);
  if (!canManage && comment.authorId !== req.user.id) {
    throw new ApiError(403, "Not allowed to delete this comment", "FORBIDDEN");
  }

  await prisma.comment.delete({ where: { id } });
  res.status(200).json({ success: true, message: "Comment deleted" });
});
