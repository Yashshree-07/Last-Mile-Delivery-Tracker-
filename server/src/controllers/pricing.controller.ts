import { Request, Response, NextFunction } from "express";
import pricingEngine from "../services/pricing.service";

export class PricingController {
  async calculatePrice(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        length,
        breadth,
        height,
        actualWeight,
        orderType,
        paymentType,
        pickupArea,
        dropArea,
      } = req.body;

      if (
        !length ||
        !breadth ||
        !height ||
        actualWeight === undefined ||
        actualWeight === null ||
        !orderType ||
        !paymentType ||
        !pickupArea ||
        !dropArea
      ) {
        return res.status(400).json({
          success: false,
          error:
            "All fields required: length, breadth, height, actualWeight, orderType, paymentType, pickupArea, dropArea",
        });
      }

      const breakdown = await pricingEngine.calculatePrice({
        length: Number(length),
        breadth: Number(breadth),
        height: Number(height),
        actualWeight: Number(actualWeight),
        orderType,
        paymentType,
        pickupArea,
        dropArea,
      });

      res.json({ success: true, data: breakdown });
    } catch (error) {
      next(error);
    }
  }
}

export default new PricingController();
