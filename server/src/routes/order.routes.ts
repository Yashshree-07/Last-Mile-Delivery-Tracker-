import { Router } from "express";
import orderController from "../controllers/order.controller";
import { authenticate, authorize } from "../middleware/auth";

const router = Router();

// Customer routes
router.post(
  "/",
  authenticate,
  authorize("CUSTOMER"),
  orderController.createOrder
);

router.get(
  "/my-orders",
  authenticate,
  authorize("CUSTOMER"),
  orderController.getMyOrders
);

router.patch(
  "/:id/reschedule",
  authenticate,
  authorize("CUSTOMER"),
  orderController.reschedule
);

// Agent routes
router.get(
  "/agent/assigned",
  authenticate,
  authorize("AGENT"),
  orderController.getAgentOrders
);

router.patch(
  "/:id/status",
  authenticate,
  authorize("AGENT", "ADMIN"),
  orderController.updateStatus
);

// Shared routes (all roles)
router.get(
  "/:id",
  authenticate,
  orderController.getOrder
);

router.get(
  "/:id/tracking",
  authenticate,
  orderController.getTracking
);

// Admin routes
router.get(
  "/",
  authenticate,
  authorize("ADMIN"),
  orderController.getAllOrders
);

router.post(
  "/:id/auto-assign",
  authenticate,
  authorize("ADMIN"),
  orderController.autoAssign
);

router.post(
  "/:id/assign",
  authenticate,
  authorize("ADMIN"),
  orderController.manualAssign
);

export default router;
