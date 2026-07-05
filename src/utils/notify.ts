import { getIO } from "../config/socket.js";
import { prisma } from "../config/prisma.js";

export const createNotification = async ({
  userId,
  type,
  message,
  taskId,
  projectId
}: {
  userId: string;
  type: string;
  message: string;
  taskId?: string;
  projectId?: string;
}) => {
  const notification = await prisma.notification.create({
    data: {
      userId,
      type,
      message,
      taskId,
      projectId
    }
  });

  const io = getIO();
  io.to(`user:${userId}`).emit("notification", {
    id: notification.id,
    type: notification.type,
    message: notification.message,
    taskId: notification.taskId ?? undefined,
    projectId: notification.projectId ?? undefined,
    createdAt: notification.createdAt.toISOString()
  });

  return notification;
};

export const notifyTaskAssigned = async ({
  assigneeId,
  taskTitle,
  taskId,
  projectId,
  assignedByName
}: {
  assigneeId: string;
  taskTitle: string;
  taskId: string;
  projectId: string;
  assignedByName: string;
}) => {
  return createNotification({
    userId: assigneeId,
    type: "TASK_ASSIGNED",
    message: `You were assigned to task "${taskTitle}" by ${assignedByName}`,
    taskId,
    projectId
  });
};

export const notifyTaskUpdated = async ({
  userId,
  taskTitle,
  taskId,
  projectId,
  updaterName
}: {
  userId: string;
  taskTitle: string;
  taskId: string;
  projectId: string;
  updaterName: string;
}) => {
  return createNotification({
    userId,
    type: "TASK_UPDATED",
    message: `Task "${taskTitle}" was updated by ${updaterName}`,
    taskId,
    projectId
  });
};

export const notifyCommentAdded = async ({
  userId,
  taskTitle,
  taskId,
  projectId,
  commenterName
}: {
  userId: string;
  taskTitle: string;
  taskId: string;
  projectId: string;
  commenterName: string;
}) => {
  return createNotification({
    userId,
    type: "COMMENT_ADDED",
    message: `${commenterName} commented on task "${taskTitle}"`,
    taskId,
    projectId
  });
};
