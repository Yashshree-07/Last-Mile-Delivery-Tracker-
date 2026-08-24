import { Router } from "express";
import ratecardController from "../controllers/ratecard.controller";
import { authenticate, authorize } from "../middleware/auth";

const router = Router();

router.use(authenticate, authorize("ADMIN"));

router.post("/", ratecardController.createRateCard);
router.get("/", ratecardController.getRateCards);
router.get("/weight-slabs", ratecardController.getWeightSlabs);
router.get("/:id", ratecardController.getRateCardById);
router.put("/:id", ratecardController.updateRateCard);
router.patch("/:id/toggle", ratecardController.toggleActive);
router.delete("/:id", ratecardController.deleteRateCard);

router.post("/weight-slabs", ratecardController.createWeightSlab);
router.delete("/weight-slabs/:id", ratecardController.deleteWeightSlab);

export default router;
