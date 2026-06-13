import { Router } from "express";
import {
  getDashboardStats,
  getProfitReport,
  getTopMedicines,
  getExpiringMedicines,
  getLowStock,
} from "../controllers/report.controller.js";
import { authMiddleware, roleGuard } from "../middleware/auth.js";

const router = Router();
router.use(authMiddleware);
router.use(roleGuard(["admin"]));

router.get("/dashboard", getDashboardStats);
router.get("/profit", getProfitReport);
router.get("/top-medicines", getTopMedicines);
router.get("/expiring", getExpiringMedicines);
router.get("/low-stock", getLowStock);

export default router;
