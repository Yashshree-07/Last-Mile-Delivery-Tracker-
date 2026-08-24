import { Router } from "express";
import zoneController from "../controllers/zone.controller";
import { authenticate, authorize } from "../middleware/auth";

const router = Router();

// All zone routes require admin
router.use(authenticate, authorize("ADMIN"));

router.post("/", zoneController.createZone);
router.get("/", zoneController.getZones);
router.get("/lookup-area", zoneController.lookupAreaZone);
router.get("/:id", zoneController.getZoneById);
router.put("/:id", zoneController.updateZone);
router.delete("/:id", zoneController.deleteZone);

router.post("/areas", zoneController.addArea);
router.delete("/areas/:areaId", zoneController.removeArea);

export default router;
