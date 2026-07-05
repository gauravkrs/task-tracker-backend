import type { Server as HttpServer } from "http";
import type { Socket } from "socket.io";

export interface ServerToClientEvents {
  notification: (payload: {
    id: string;
    type: string;
    message: string;
    taskId?: string;
    projectId?: string;
    createdAt: string;
  }) => void;
  taskUpdated: (payload: {
    taskId: string;
    updatedBy: string;
    changes: Record<string, unknown>;
  }) => void;
}

export interface ClientToServerEvents {
  joinProject: (projectId: string) => void;
  markRead: (notificationId: string) => void;
}

export interface InterServerEvents {
  ping: () => void;
}

export interface SocketData {
  userId: string;
}

export type TypedSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

export interface SocketIOServer {
  attach: (httpServer: HttpServer) => void;
}
