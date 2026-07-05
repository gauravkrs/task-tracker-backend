import { Router } from "express";
import { requireAuth } from "../../middlewares/authMiddleware.js";
import { validateRequest } from "../../middlewares/validateRequest.js";
import {
  commentIdSchema,
  createCommentSchema,
  taskCommentsSchema,
  updateCommentSchema
} from "./comments.schemas.js";
import {
  createComment,
  deleteComment,
  listTaskComments,
  updateComment
} from "./comments.controller.js";

const router = Router();

router.post("/tasks/:taskId", requireAuth, validateRequest(createCommentSchema), createComment);
router.get("/tasks/:taskId", requireAuth, validateRequest(taskCommentsSchema), listTaskComments);
router.put("/:id", requireAuth, validateRequest(updateCommentSchema), updateComment);
router.delete("/:id", requireAuth, validateRequest(commentIdSchema), deleteComment);

export const commentRoutes = router;
