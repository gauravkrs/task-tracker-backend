import jwt from "jsonwebtoken";
import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw new ApiError(401, "Missing or invalid authorization header", "UNAUTHORIZED");
  }

  const token = header.slice(7);
  let payload;
  try {
    payload = jwt.verify(token, env.jwtAccessSecret);
  } catch {
    throw new ApiError(401, "Invalid or expired access token", "UNAUTHORIZED");
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, name: true, email: true, avatarUrl: true, createdAt: true, updatedAt: true }
  });

  if (!user) {
    throw new ApiError(401, "User no longer exists", "UNAUTHORIZED");
  }

  req.user = user;
  next();
});

export const requireProjectRole = (...roles) => {
  return asyncHandler(async (req, _res, next) => {
    const projectId = req.params.id || req.params.projectId || req.body.projectId;
    if (!projectId) {
      throw new ApiError(400, "Project id is required for authorization", "VALIDATION_ERROR");
    }

    const member = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId: req.user.id
        }
      }
    });

    if (!member) {
      throw new ApiError(403, "You are not a member of this project", "FORBIDDEN");
    }

    if (roles.length > 0 && !roles.includes(member.role)) {
      throw new ApiError(403, "Insufficient project permissions", "FORBIDDEN");
    }

    req.projectMembership = member;
    next();
  });
};
