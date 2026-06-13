import { Router } from "express";
import { 
  getMedicines, 
  getMedicine,
  getMedicineByBarcode,
  createMedicine, 
  updateMedicine, 
  deleteMedicine, 
  getAlerts 
} from "../controllers/medicine.controller.js";
import { authMiddleware, roleGuard } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as schemas from "shared";

const router = Router();

router.use(authMiddleware);

router.get("/", getMedicines);
router.get("/alerts", getAlerts);
router.get("/barcode/:barcode", getMedicineByBarcode);
router.get("/:id", getMedicine);
router.post("/", roleGuard(["admin"]), validate(schemas.medicineSchema), createMedicine);
router.put("/:id", roleGuard(["admin"]), validate(schemas.medicineUpdateSchema), updateMedicine);
router.delete("/:id", roleGuard(["admin"]), deleteMedicine);

export default router;
