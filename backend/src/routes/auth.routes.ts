import { Router } from "express";
import { login, logout, refresh } from "../controllers/auth.controller.js";
import { validate } from "../middleware/validate.js";
import * as schemas from "shared";

const router = Router();

router.post("/login", validate(schemas.loginSchema), login);
router.post("/refresh", refresh);
router.post("/logout", logout);

export default router;
