import { Router } from "express";
import pricingController from "../controllers/pricing.controller";
import { authenticate, authorize } from "../middleware/auth";

const router = Router();

/**
 * @swagger
 * /api/pricing/calculate:
 *   post:
 *     tags: [Pricing]
 *     summary: Calculate delivery price with full breakdown
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [length, breadth, height, actualWeight, orderType, paymentType, pickupArea, dropArea]
 *             properties:
 *               length:
 *                 type: number
 *                 example: 50
 *               breadth:
 *                 type: number
 *                 example: 40
 *               height:
 *                 type: number
 *                 example: 30
 *               actualWeight:
 *                 type: number
 *                 example: 8
 *               orderType:
 *                 type: string
 *                 enum: [B2B, B2C]
 *               paymentType:
 *                 type: string
 *                 enum: [PREPAID, COD]
 *               pickupArea:
 *                 type: string
 *                 example: Katpadi
 *               dropArea:
 *                 type: string
 *                 example: Tambaram
 *     responses:
 *       200:
 *         description: Price breakdown with all details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/PriceBreakdown'
 *       400:
 *         description: Invalid input or area not found
 */
router.post(
  "/calculate",
  authenticate,
  authorize("CUSTOMER", "ADMIN"),
  pricingController.calculatePrice
);

export default router;
