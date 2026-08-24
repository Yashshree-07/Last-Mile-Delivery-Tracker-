import { Router } from "express";
import auditController from "../controllers/audit.controller";
import { authenticate, authorize } from "../middleware/auth";

const router = Router();

router.use(authenticate, authorize("ADMIN"));

router.get("/log", auditController.getAuditLog);
router.get("/orders", auditController.getOrderAudit);
router.get("/dashboard", auditController.getDashboardStats);

export default router;
