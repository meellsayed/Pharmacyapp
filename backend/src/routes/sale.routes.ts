import { Router } from "express";
import { createSale, getSales, getSale } from "../controllers/sale.controller.js";
import { authMiddleware } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as schemas from "shared";

const router = Router();

router.use(authMiddleware);

router.get("/", getSales);
router.get("/:id", getSale);
router.post("/", validate(schemas.createSaleSchema), createSale);

export default router;
