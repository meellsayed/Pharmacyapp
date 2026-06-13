import { Router } from "express";
import { getUsers, createUser, updateUser, deleteUser } from "../controllers/user.controller.js";
import { authMiddleware, roleGuard } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as schemas from "shared";

const router = Router();
router.use(authMiddleware);
router.use(roleGuard(["admin"]));

router.get("/", getUsers);
router.post("/", validate(schemas.userCreateSchema), createUser);
router.put("/:id", validate(schemas.userUpdateSchema), updateUser);
router.delete("/:id", deleteUser);

export default router;
