import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { prisma } from "../../config/prisma.js";
import { env } from "../../config/env.js";
import { ApiError } from "../../utils/apiError.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import {
  signAccessToken,
  signRefreshToken,
  getRefreshTokenExpiryDate
} from "../../utils/token.js";

const authPayload = (user, accessToken, refreshToken) => ({
  success: true,
  data: {
    user,
    tokens: {
      accessToken,
      refreshToken
    }
  }
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.validated.body;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ApiError(409, "Email already registered", "CONFLICT");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { name, email, passwordHash },
    select: { id: true, name: true, email: true, avatarUrl: true, createdAt: true, updatedAt: true }
  });

  const refreshTokenRecord = await prisma.refreshToken.create({
    data: {
      userId: user.id,
      token: crypto.randomUUID(),
      expiresAt: getRefreshTokenExpiryDate()
    }
  });

  const accessToken = signAccessToken(user.id);
  const refreshToken = signRefreshToken(user.id, refreshTokenRecord.id);

  res.status(201).json(authPayload(user, accessToken, refreshToken));
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.validated.body;
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    throw new ApiError(401, "Invalid credentials", "UNAUTHORIZED");
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, "Invalid credentials", "UNAUTHORIZED");
  }

  const refreshTokenRecord = await prisma.refreshToken.create({
    data: {
      userId: user.id,
      token: crypto.randomUUID(),
      expiresAt: getRefreshTokenExpiryDate()
    }
  });

  const accessToken = signAccessToken(user.id);
  const refreshToken = signRefreshToken(user.id, refreshTokenRecord.id);

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };

  res.status(200).json(authPayload(safeUser, accessToken, refreshToken));
});

export const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.validated.body;

  let payload;
  try {
    payload = jwt.verify(refreshToken, env.jwtRefreshSecret);
  } catch {
    throw new ApiError(401, "Invalid or expired refresh token", "UNAUTHORIZED");
  }

  const tokenRecord = await prisma.refreshToken.findUnique({ where: { id: payload.tid } });
  if (!tokenRecord || tokenRecord.userId !== payload.sub || tokenRecord.expiresAt < new Date()) {
    throw new ApiError(401, "Refresh token not recognized", "UNAUTHORIZED");
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, name: true, email: true, avatarUrl: true, createdAt: true, updatedAt: true }
  });

  if (!user) {
    throw new ApiError(401, "User no longer exists", "UNAUTHORIZED");
  }

  const newAccessToken = signAccessToken(user.id);
  const newRefreshToken = signRefreshToken(user.id, tokenRecord.id);

  res.status(200).json(authPayload(user, newAccessToken, newRefreshToken));
});

export const logout = asyncHandler(async (req, res) => {
  const { refreshToken } = req.validated.body;

  let payload;
  try {
    payload = jwt.verify(refreshToken, env.jwtRefreshSecret);
  } catch {
    res.status(200).json({ success: true, message: "Logged out" });
    return;
  }

  await prisma.refreshToken.deleteMany({ where: { id: payload.tid, userId: payload.sub } });
  res.status(200).json({ success: true, message: "Logged out" });
});
