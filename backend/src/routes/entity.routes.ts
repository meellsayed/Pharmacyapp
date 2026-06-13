import { Router } from "express";
import {
  getCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory,
  getSuppliers,
  getSupplier,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} from "../controllers/entities.controller.js";
import { authMiddleware, roleGuard } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as schemas from "shared";

const router = Router();
router.use(authMiddleware);

router.get("/categories", getCategories);
router.get("/categories/:id", getCategory);
router.post("/categories", roleGuard(["admin"]), validate(schemas.categorySchema), createCategory);
router.put("/categories/:id", roleGuard(["admin"]), validate(schemas.categoryUpdateSchema), updateCategory);
router.delete("/categories/:id", roleGuard(["admin"]), deleteCategory);

router.get("/suppliers", getSuppliers);
router.get("/suppliers/:id", getSupplier);
router.post("/suppliers", roleGuard(["admin"]), validate(schemas.supplierSchema), createSupplier);
router.put("/suppliers/:id", roleGuard(["admin"]), validate(schemas.supplierUpdateSchema), updateSupplier);
router.delete("/suppliers/:id", roleGuard(["admin"]), deleteSupplier);

export default router;
