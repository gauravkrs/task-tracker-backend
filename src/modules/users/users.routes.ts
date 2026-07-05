import { Router } from "express";
import { requireAuth } from "../../middlewares/authMiddleware.js";
import { validateRequest } from "../../middlewares/validateRequest.js";
import { getMe, updateMe } from "./users.controller.js";
import { updateMeSchema } from "./users.schemas.js";

const router = Router();

router.get("/me", requireAuth, getMe);
router.put("/me", requireAuth, validateRequest(updateMeSchema), updateMe);

export const userRoutes = router;
