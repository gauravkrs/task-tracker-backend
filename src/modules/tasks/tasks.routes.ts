import { Router } from "express";
import { requireAuth } from "../../middlewares/authMiddleware.js";
import { validateRequest } from "../../middlewares/validateRequest.js";
import {
  assignTask,
  createTask,
  deleteTask,
  getTaskById,
  listTasks,
  updateTask,
  updateTaskStatus
} from "./tasks.controller.js";
import {
  assignTaskSchema,
  createTaskSchema,
  listTasksSchema,
  taskIdParamSchema,
  updateStatusSchema,
  updateTaskSchema
} from "./tasks.schemas.js";

const router = Router();

router.post("/", requireAuth, validateRequest(createTaskSchema), createTask);
router.get("/", requireAuth, validateRequest(listTasksSchema), listTasks);
router.get("/:id", requireAuth, validateRequest(taskIdParamSchema), getTaskById);
router.put("/:id", requireAuth, validateRequest(updateTaskSchema), updateTask);
router.patch("/:id/status", requireAuth, validateRequest(updateStatusSchema), updateTaskStatus);
router.patch("/:id/assign", requireAuth, validateRequest(assignTaskSchema), assignTask);
router.delete("/:id", requireAuth, validateRequest(taskIdParamSchema), deleteTask);

export const taskRoutes = router;
