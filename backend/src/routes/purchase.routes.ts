import { Router } from "express";
import { createPurchase, getPurchases, getPurchase } from "../controllers/purchase.controller.js";
import { authMiddleware, roleGuard } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as schemas from "shared";

const router = Router();

router.use(authMiddleware);
router.use(roleGuard(["admin"]));

router.get("/", getPurchases);
router.get("/:id", getPurchase);
router.post("/", validate(schemas.createPurchaseSchema), createPurchase);

export default router;
