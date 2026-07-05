import jwt from "jsonwebtoken";
import crypto from "crypto";
import { env } from "../config/env.js";

const parseExpiryToMs = (expiry) => {
  if (typeof expiry === "number") {
    return expiry * 1000;
  }

  const match = String(expiry).trim().match(/^(\d+)([smhd])$/i);
  if (!match) {
    return 15 * 60 * 1000;
  }

  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  const factors = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000
  };

  return value * factors[unit];
};

export const signAccessToken = (userId) => {
  return jwt.sign({ sub: userId }, env.jwtAccessSecret, {
    expiresIn: env.jwtAccessExpiresIn as any
  });
};

export const signRefreshToken = (userId, tokenId) => {
  return jwt.sign({ sub: userId, tid: tokenId }, env.jwtRefreshSecret, {
    expiresIn: env.jwtRefreshExpiresIn as any
  });
};

export const getRefreshTokenExpiryDate = () => {
  const ttl = parseExpiryToMs(env.jwtRefreshExpiresIn);
  return new Date(Date.now() + ttl);
};

export const generateInviteToken = () => {
  return crypto.randomBytes(24).toString("hex");
};
