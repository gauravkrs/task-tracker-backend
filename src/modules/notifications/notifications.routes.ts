import { Router } from "express";
import { requireAuth } from "../../middlewares/authMiddleware.js";
import { listNotifications, markAsRead, markAllAsRead } from "./notifications.controller.js";

const router = Router();

router.get("/", requireAuth, listNotifications);
router.patch("/read-all", requireAuth, markAllAsRead);
router.patch("/:id/read", requireAuth, markAsRead);

export const notificationRoutes = router;
