import { Request, Response, NextFunction } from "express";
import ratecardService from "../services/ratecard.service";
import { OrderType, RouteType } from "@prisma/client";

export class RateCardController {
  async createRateCard(req: Request, res: Response, next: NextFunction) {
    try {
      const { name, orderType, routeType, ratePerKg, minCharge, codSurcharge, zoneId } = req.body;

      if (!name || !orderType || !routeType || ratePerKg === undefined) {
        return res.status(400).json({
          success: false,
          error: "name, orderType, routeType, and ratePerKg are required",
        });
      }

      if (!["B2B", "B2C"].includes(orderType)) {
        return res.status(400).json({
          success: false,
          error: "orderType must be B2B or B2C",
        });
      }

      if (!["INTRA_ZONE", "INTER_ZONE"].includes(routeType)) {
        return res.status(400).json({
          success: false,
          error: "routeType must be INTRA_ZONE or INTER_ZONE",
        });
      }

      const card = await ratecardService.createRateCard({
        name,
        orderType: orderType as OrderType,
        routeType: routeType as RouteType,
        ratePerKg: Number(ratePerKg),
        minCharge: minCharge ? Number(minCharge) : undefined,
        codSurcharge: codSurcharge ? Number(codSurcharge) : undefined,
        zoneId,
      });

      res.status(201).json({ success: true, data: card });
    } catch (error) {
      next(error);
    }
  }

  async getRateCards(req: Request, res: Response, next: NextFunction) {
    try {
      const { orderType, routeType, isActive } = req.query;

      const filters: any = {};
      if (orderType) filters.orderType = orderType as OrderType;
      if (routeType) filters.routeType = routeType as RouteType;
      if (isActive !== undefined) filters.isActive = isActive === "true";

      const cards = await ratecardService.getRateCards(filters);
      res.json({ success: true, data: cards });
    } catch (error) {
      next(error);
    }
  }

  async getRateCardById(req: Request, res: Response, next: NextFunction) {
    try {
      const card = await ratecardService.getRateCardById(req.params.id);
      res.json({ success: true, data: card });
    } catch (error) {
      next(error);
    }
  }

  async updateRateCard(req: Request, res: Response, next: NextFunction) {
    try {
      const card = await ratecardService.updateRateCard(req.params.id, req.body);
      res.json({ success: true, data: card });
    } catch (error) {
      next(error);
    }
  }

  async toggleActive(req: Request, res: Response, next: NextFunction) {
    try {
      const card = await ratecardService.toggleActive(req.params.id);
      res.json({ success: true, data: card });
    } catch (error) {
      next(error);
    }
  }

  async deleteRateCard(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await ratecardService.deleteRateCard(req.params.id);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  async createWeightSlab(req: Request, res: Response, next: NextFunction) {
    try {
      const { minWeight, maxWeight, ratePerKg } = req.body;

      if (minWeight === undefined || ratePerKg === undefined) {
        return res.status(400).json({
          success: false,
          error: "minWeight and ratePerKg are required",
        });
      }

      const slab = await ratecardService.createWeightSlab({
        minWeight: Number(minWeight),
        maxWeight: maxWeight ? Number(maxWeight) : undefined,
        ratePerKg: Number(ratePerKg),
      });

      res.status(201).json({ success: true, data: slab });
    } catch (error) {
      next(error);
    }
  }

  async getWeightSlabs(_req: Request, res: Response, next: NextFunction) {
    try {
      const slabs = await ratecardService.getWeightSlabs();
      res.json({ success: true, data: slabs });
    } catch (error) {
      next(error);
    }
  }

  async deleteWeightSlab(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await ratecardService.deleteWeightSlab(req.params.id);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }
}

export default new RateCardController();
