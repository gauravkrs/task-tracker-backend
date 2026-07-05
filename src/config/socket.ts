import { Server } from "socket.io";
import type { Server as HttpServer } from "http";
import type { TypedSocket } from "../types/socket.js";

let io: Server | null = null;

export const initSocketServer = (httpServer: HttpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:3000",
      credentials: true
    }
  });

  io.on("connection", (socket: TypedSocket) => {
    console.log("Socket connected:", socket.id);

    socket.on("joinProject", (projectId: string) => {
      socket.join(`project:${projectId}`);
    });

    socket.on("disconnect", () => {
      console.log("Socket disconnected:", socket.id);
    });
  });

  return io;
};

export const getIO = (): Server => {
  if (!io) {
    throw new Error("Socket.IO not initialized");
  }
  return io;
};
