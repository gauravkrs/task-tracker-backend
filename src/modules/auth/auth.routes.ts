import { Router } from "express";
import { validateRequest } from "../../middlewares/validateRequest.js";
import { login, logout, refresh, register } from "./auth.controller.js";
import { loginSchema, logoutSchema, refreshSchema, registerSchema } from "./auth.schemas.js";

const router = Router();

router.post("/register", validateRequest(registerSchema), register);
router.post("/login", validateRequest(loginSchema), login);
router.post("/refresh", validateRequest(refreshSchema), refresh);
router.post("/logout", validateRequest(logoutSchema), logout);

export const authRoutes = router;
