import { prisma } from "../../config/prisma.js";
import { ApiError } from "../../utils/apiError.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { generateInviteToken } from "../../utils/token.js";

const ensureProjectMember = async (projectId, userId) => {
  const member = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } }
  });
  if (!member) {
    throw new ApiError(403, "You are not a member of this project", "FORBIDDEN");
  }
  return member;
};

export const createProject = asyncHandler(async (req, res) => {
  const { name, description } = req.validated.body;

  const project = await prisma.project.create({
    data: {
      name,
      description,
      ownerId: req.user.id,
      members: {
        create: {
          userId: req.user.id,
          role: "OWNER"
        }
      }
    },
    include: {
      members: {
        include: { user: { select: { id: true, name: true, email: true } } }
      }
    }
  });

  res.status(201).json({ success: true, data: project });
});

export const listProjects = asyncHandler(async (req, res) => {
  const projects = await prisma.project.findMany({
    where: {
      members: {
        some: { userId: req.user.id }
      }
    },
    orderBy: { updatedAt: "desc" },
    include: {
      members: {
        select: { role: true, user: { select: { id: true, name: true, email: true } } }
      },
      _count: { select: { tasks: true } }
    }
  });

  res.status(200).json({ success: true, data: projects });
});

export const getProjectById = asyncHandler(async (req, res) => {
  const projectId = req.validated.params.id;
  await ensureProjectMember(projectId, req.user.id);

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      members: { include: { user: { select: { id: true, name: true, email: true } } } },
      _count: { select: { tasks: true, invites: true } }
    }
  });

  if (!project) {
    throw new ApiError(404, "Project not found", "NOT_FOUND");
  }

  res.status(200).json({ success: true, data: project });
});

export const updateProject = asyncHandler(async (req, res) => {
  const projectId = req.validated.params.id;
  const membership = await ensureProjectMember(projectId, req.user.id);

  if (!["OWNER", "ADMIN"].includes(membership.role)) {
    throw new ApiError(403, "Only owner/admin can update project", "FORBIDDEN");
  }

  const data = req.validated.body;
  const project = await prisma.project.update({
    where: { id: projectId },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.description !== undefined ? { description: data.description || null } : {})
    }
  });

  res.status(200).json({ success: true, data: project });
});

export const inviteMember = asyncHandler(async (req, res) => {
  const projectId = req.validated.params.id;
  const { email, expiresInDays = 7 } = req.validated.body;
  const membership = await ensureProjectMember(projectId, req.user.id);

  if (!["OWNER", "ADMIN"].includes(membership.role)) {
    throw new ApiError(403, "Only owner/admin can invite members", "FORBIDDEN");
  }

  const token = generateInviteToken();
  const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);

  const invite = await prisma.invite.create({
    data: {
      projectId,
      email,
      token,
      invitedBy: req.user.id,
      expiresAt
    }
  });

  res.status(201).json({
    success: true,
    data: {
      ...invite,
      inviteLink: `/api/projects/invites/${token}/accept`
    }
  });
});

export const acceptInvite = asyncHandler(async (req, res) => {
  const { token } = req.validated.params;

  const invite = await prisma.invite.findUnique({ where: { token } });
  if (!invite) {
    throw new ApiError(404, "Invite not found", "NOT_FOUND");
  }

  if (invite.status !== "PENDING" || invite.expiresAt < new Date()) {
    throw new ApiError(400, "Invite is expired or inactive", "VALIDATION_ERROR");
  }

  if (invite.email.toLowerCase() !== req.user.email.toLowerCase()) {
    throw new ApiError(403, "Invite email does not match current user", "FORBIDDEN");
  }

  await prisma.$transaction([
    prisma.projectMember.upsert({
      where: {
        projectId_userId: {
          projectId: invite.projectId,
          userId: req.user.id
        }
      },
      update: {},
      create: {
        projectId: invite.projectId,
        userId: req.user.id,
        role: "MEMBER"
      }
    }),
    prisma.invite.update({
      where: { id: invite.id },
      data: { status: "ACCEPTED" }
    })
  ]);

  res.status(200).json({ success: true, message: "Joined project successfully" });
});

export const listMembers = asyncHandler(async (req, res) => {
  const projectId = req.validated.params.id;
  await ensureProjectMember(projectId, req.user.id);

  const members = await prisma.projectMember.findMany({
    where: { projectId },
    include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
    orderBy: { joinedAt: "asc" }
  });

  res.status(200).json({ success: true, data: members });
});

export const updateMemberRole = asyncHandler(async (req, res) => {
  const { id: projectId, userId } = req.validated.params;
  const { role } = req.validated.body;

  const current = await ensureProjectMember(projectId, req.user.id);
  if (current.role !== "OWNER") {
    throw new ApiError(403, "Only project owner can change roles", "FORBIDDEN");
  }

  const membership = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } }
  });

  if (!membership) {
    throw new ApiError(404, "Member not found", "NOT_FOUND");
  }

  if (membership.role === "OWNER") {
    throw new ApiError(400, "Owner role cannot be reassigned", "VALIDATION_ERROR");
  }

  const updated = await prisma.projectMember.update({
    where: { id: membership.id },
    data: { role }
  });

  res.status(200).json({ success: true, data: updated });
});
