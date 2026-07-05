import fs from "fs";
import path from "path";
import { prisma } from "../../config/prisma.js";
import { ApiError } from "../../utils/apiError.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const ensureTaskMembership = async (taskId, userId) => {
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

export const uploadAttachment = asyncHandler(async (req, res) => {
  const { taskId } = req.validated.params;
  await ensureTaskMembership(taskId, req.user.id);

  if (!req.file) {
    throw new ApiError(400, "Attachment file is required", "VALIDATION_ERROR");
  }

  const attachment = await prisma.attachment.create({
    data: {
      taskId,
      uploadedBy: req.user.id,
      fileName: req.file.originalname,
      filePath: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size
    },
    include: {
      user: { select: { id: true, name: true, email: true } }
    }
  });

  res.status(201).json({ success: true, data: attachment });
});

export const listAttachments = asyncHandler(async (req, res) => {
  const { taskId } = req.validated.params;
  await ensureTaskMembership(taskId, req.user.id);

  const attachments = await prisma.attachment.findMany({
    where: { taskId },
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: "desc" }
  });

  res.status(200).json({ success: true, data: attachments });
});

export const deleteAttachment = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;

  const attachment = await prisma.attachment.findUnique({
    where: { id },
    include: { task: true }
  });

  if (!attachment) {
    throw new ApiError(404, "Attachment not found", "NOT_FOUND");
  }

  const membership = await prisma.projectMember.findUnique({
    where: {
      projectId_userId: {
        projectId: attachment.task.projectId,
        userId: req.user.id
      }
    }
  });

  if (!membership) {
    throw new ApiError(403, "You are not a member of this project", "FORBIDDEN");
  }

  const canManage = ["OWNER", "ADMIN"].includes(membership.role);
  if (!canManage && attachment.uploadedBy !== req.user.id) {
    throw new ApiError(403, "Not allowed to delete this attachment", "FORBIDDEN");
  }

  await prisma.attachment.delete({ where: { id } });

  const fileAbsolutePath = path.resolve("uploads", attachment.filePath);
  if (fs.existsSync(fileAbsolutePath)) {
    fs.unlinkSync(fileAbsolutePath);
  }

  res.status(200).json({ success: true, message: "Attachment deleted" });
});
