import { Router } from "express";
import { requireAuth } from "../../middlewares/authMiddleware.js";
import { upload } from "../../middlewares/uploadMiddleware.js";
import { validateRequest } from "../../middlewares/validateRequest.js";
import { attachmentIdSchema, taskIdSchema } from "./attachments.schemas.js";
import { deleteAttachment, listAttachments, uploadAttachment } from "./attachments.controller.js";

const router = Router();

router.post("/tasks/:taskId", requireAuth, validateRequest(taskIdSchema), upload.single("file"), uploadAttachment);
router.get("/tasks/:taskId", requireAuth, validateRequest(taskIdSchema), listAttachments);
router.delete("/:id", requireAuth, validateRequest(attachmentIdSchema), deleteAttachment);

export const attachmentRoutes = router;
