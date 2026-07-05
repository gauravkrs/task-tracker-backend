import { prisma } from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, data: req.user });
});

export const updateMe = asyncHandler(async (req, res) => {
  const data = req.validated.body;

  const user = await prisma.user.update({
    where: { id: req.user.id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.avatarUrl !== undefined ? { avatarUrl: data.avatarUrl || null } : {})
    },
    select: { id: true, name: true, email: true, avatarUrl: true, createdAt: true, updatedAt: true }
  });

  res.status(200).json({ success: true, data: user });
});
