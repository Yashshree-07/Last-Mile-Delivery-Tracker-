import { Request, Response, NextFunction } from "express";
import zoneService from "../services/zone.service";

export class ZoneController {
  async createZone(req: Request, res: Response, next: NextFunction) {
    try {
      const { name } = req.body;
      if (!name) {
        return res.status(400).json({ success: false, error: "Zone name is required" });
      }
      const zone = await zoneService.createZone({ name });
      res.status(201).json({ success: true, data: zone });
    } catch (error) {
      next(error);
    }
  }

  async getZones(_req: Request, res: Response, next: NextFunction) {
    try {
      const zones = await zoneService.getZones();
      res.json({ success: true, data: zones });
    } catch (error) {
      next(error);
    }
  }

  async getZoneById(req: Request, res: Response, next: NextFunction) {
    try {
      const zone = await zoneService.getZoneById(req.params.id);
      res.json({ success: true, data: zone });
    } catch (error) {
      next(error);
    }
  }

  async updateZone(req: Request, res: Response, next: NextFunction) {
    try {
      const zone = await zoneService.updateZone(req.params.id, req.body);
      res.json({ success: true, data: zone });
    } catch (error) {
      next(error);
    }
  }

  async deleteZone(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await zoneService.deleteZone(req.params.id);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  async addArea(req: Request, res: Response, next: NextFunction) {
    try {
      const { name, zoneId } = req.body;
      if (!name || !zoneId) {
        return res.status(400).json({
          success: false,
          error: "Area name and zoneId are required",
        });
      }
      const area = await zoneService.addAreaToZone({ name, zoneId });
      res.status(201).json({ success: true, data: area });
    } catch (error) {
      next(error);
    }
  }

  async removeArea(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await zoneService.removeAreaFromZone(req.params.areaId);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  async lookupAreaZone(req: Request, res: Response, next: NextFunction) {
    try {
      const { area } = req.query;
      if (!area || typeof area !== "string") {
        return res.status(400).json({
          success: false,
          error: "Area query parameter is required",
        });
      }
      const result = await zoneService.getAreaZoneMapping(area);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }
}

export default new ZoneController();
