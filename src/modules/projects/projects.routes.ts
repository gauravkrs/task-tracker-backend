import { Router } from "express";
import { requireAuth } from "../../middlewares/authMiddleware.js";
import { validateRequest } from "../../middlewares/validateRequest.js";
import {
  acceptInvite,
  createProject,
  getProjectById,
  inviteMember,
  listMembers,
  listProjects,
  updateMemberRole,
  updateProject
} from "./projects.controller.js";
import {
  acceptInviteSchema,
  createProjectSchema,
  inviteSchema,
  projectIdParamSchema,
  updateMemberRoleSchema,
  updateProjectSchema
} from "./projects.schemas.js";

const router = Router();

router.post("/", requireAuth, validateRequest(createProjectSchema), createProject);
router.get("/", requireAuth, listProjects);
router.get("/:id", requireAuth, validateRequest(projectIdParamSchema), getProjectById);
router.put("/:id", requireAuth, validateRequest(updateProjectSchema), updateProject);

router.post("/:id/invites", requireAuth, validateRequest(inviteSchema), inviteMember);
router.post("/invites/:token/accept", requireAuth, validateRequest(acceptInviteSchema), acceptInvite);

router.get("/:id/members", requireAuth, validateRequest(projectIdParamSchema), listMembers);
router.patch("/:id/members/:userId/role", requireAuth, validateRequest(updateMemberRoleSchema), updateMemberRole);

export const projectRoutes = router;
