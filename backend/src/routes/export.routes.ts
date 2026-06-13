import { Router } from "express";
import { exportInventory, exportSales } from "../controllers/export.controller.js";
import { authMiddleware, roleGuard } from "../middleware/auth.js";

const router = Router();
router.use(authMiddleware);
router.use(roleGuard(["admin"]));

router.get("/sales", exportSales);
router.get("/inventory", exportInventory);

export default router;
