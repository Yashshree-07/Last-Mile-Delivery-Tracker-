import prisma from "../utils/prisma";
import { AppError } from "../middleware/errorHandler";
import { OrderType } from "@prisma/client";

interface PricingInput {
  length: number;
  breadth: number;
  height: number;
  actualWeight: number;
  orderType: OrderType;
  paymentType: "PREPAID" | "COD";
  pickupArea: string;
  dropArea: string;
}

interface PriceBreakdown {
  actualWeight: number;
  volumetricWeight: number;
  billableWeight: number;
  pickupZone: { id: string; name: string };
  dropZone: { id: string; name: string };
  routeType: "INTRA_ZONE" | "INTER_ZONE";
  ratePerKg: number;
  baseCharge: number;
  codSurcharge: number;
  totalCharge: number;
  rateCardName: string;
}

export class PricingEngine {
  async calculatePrice(input: PricingInput): Promise<PriceBreakdown> {
    this.validateInput(input);

    const pickupZone = await this.detectZone(input.pickupArea);
    const dropZone = await this.detectZone(input.dropArea);

    const routeType =
      pickupZone.id === dropZone.id ? "INTRA_ZONE" : "INTER_ZONE";

    const volumetricWeight = this.calculateVolumetricWeight(
      input.length,
      input.breadth,
      input.height
    );

    const billableWeight = Math.max(input.actualWeight, volumetricWeight);

    const rateCard = await this.findRateCard(input.orderType, routeType);

    const baseCharge = Math.max(
      billableWeight * rateCard.ratePerKg,
      rateCard.minCharge
    );

    const codSurcharge =
      input.paymentType === "COD" ? rateCard.codSurcharge : 0;

    const totalCharge = baseCharge + codSurcharge;

    return {
      actualWeight: input.actualWeight,
      volumetricWeight,
      billableWeight,
      pickupZone: { id: pickupZone.id, name: pickupZone.name },
      dropZone: { id: dropZone.id, name: dropZone.name },
      routeType,
      ratePerKg: rateCard.ratePerKg,
      baseCharge,
      codSurcharge,
      totalCharge,
      rateCardName: rateCard.name,
    };
  }

  calculateVolumetricWeight(
    length: number,
    breadth: number,
    height: number
  ): number {
    const vol = (length * breadth * height) / 5000;
    return Math.round(vol * 100) / 100;
  }

  async detectZone(areaName: string) {
    const area = await prisma.area.findFirst({
      where: {
        name: { equals: areaName, mode: "insensitive" },
        isActive: true,
      },
      include: {
        zone: { select: { id: true, name: true } },
      },
    });

    if (!area) {
      throw new AppError(
        `No zone found for area: "${areaName}". Please check the area name or ask admin to create it.`,
        400
      );
    }

    return area.zone;
  }

  async findRateCard(orderType: OrderType, routeType: "INTRA_ZONE" | "INTER_ZONE") {
    const card = await prisma.rateCard.findFirst({
      where: {
        orderType,
        routeType,
        isActive: true,
        zoneId: null,
      },
    });

    if (!card) {
      throw new AppError(
        `No active rate card found for ${orderType} ${routeType}. Please contact admin.`,
        400
      );
    }

    return card;
  }

  private validateInput(input: PricingInput) {
    if (input.length <= 0 || input.breadth <= 0 || input.height <= 0) {
      throw new AppError(
        "Package dimensions must be positive (length, breadth, height > 0)",
        400
      );
    }

    if (input.actualWeight <= 0) {
      throw new AppError("Actual weight must be positive", 400);
    }

    if (!["B2B", "B2C"].includes(input.orderType)) {
      throw new AppError("Order type must be B2B or B2C", 400);
    }

    if (!["PREPAID", "COD"].includes(input.paymentType)) {
      throw new AppError("Payment type must be PREPAID or COD", 400);
    }

    if (!input.pickupArea || !input.dropArea) {
      throw new AppError("Pickup and drop areas are required", 400);
    }
  }
}

export default new PricingEngine();
