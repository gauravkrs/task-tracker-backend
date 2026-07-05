import type { ProjectMember } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        name: string;
        email: string;
        avatarUrl: string | null;
        createdAt: Date;
        updatedAt: Date;
      };
      validated?: any;
      projectMembership?: ProjectMember;
    }
  }
}

export {};
