import prisma from "../utils/prisma";
import { AppError } from "../middleware/errorHandler";
import { OrderType, RouteType } from "@prisma/client";

interface CreateRateCardInput {
  name: string;
  orderType: OrderType;
  routeType: RouteType;
  ratePerKg: number;
  minCharge?: number;
  codSurcharge?: number;
  zoneId?: string;
}

interface UpdateRateCardInput {
  name?: string;
  ratePerKg?: number;
  minCharge?: number;
  codSurcharge?: number;
  isActive?: boolean;
}

interface CreateWeightSlabInput {
  minWeight: number;
  maxWeight?: number;
  ratePerKg: number;
}

export class RateCardService {
  async createRateCard(input: CreateRateCardInput) {
    if (input.ratePerKg <= 0) {
      throw new AppError("Rate per kg must be positive", 400);
    }

    if (input.zoneId) {
      const zone = await prisma.zone.findUnique({ where: { id: input.zoneId } });
      if (!zone) {
        throw new AppError("Zone not found", 404);
      }
    }

    const existing = await prisma.rateCard.findFirst({
      where: {
        orderType: input.orderType,
        routeType: input.routeType,
        zoneId: input.zoneId || null,
      },
    });

    if (existing) {
      throw new AppError(
        "Rate card already exists for this order type, route type, and zone",
        400
      );
    }

    return prisma.rateCard.create({
      data: {
        name: input.name,
        orderType: input.orderType,
        routeType: input.routeType,
        ratePerKg: input.ratePerKg,
        minCharge: input.minCharge || 0,
        codSurcharge: input.codSurcharge || 0,
        zoneId: input.zoneId || null,
      },
      include: {
        zone: { select: { id: true, name: true } },
      },
    });
  }

  async getRateCards(filters?: { orderType?: OrderType; routeType?: RouteType; isActive?: boolean }) {
    const where: any = {};

    if (filters?.orderType) where.orderType = filters.orderType;
    if (filters?.routeType) where.routeType = filters.routeType;
    if (filters?.isActive !== undefined) where.isActive = filters.isActive;

    return prisma.rateCard.findMany({
      where,
      include: {
        zone: { select: { id: true, name: true } },
      },
      orderBy: [{ orderType: "asc" }, { routeType: "asc" }],
    });
  }

  async getRateCardById(id: string) {
    const card = await prisma.rateCard.findUnique({
      where: { id },
      include: {
        zone: { select: { id: true, name: true } },
      },
    });

    if (!card) {
      throw new AppError("Rate card not found", 404);
    }

    return card;
  }

  async updateRateCard(id: string, input: UpdateRateCardInput) {
    const card = await prisma.rateCard.findUnique({ where: { id } });

    if (!card) {
      throw new AppError("Rate card not found", 404);
    }

    if (input.ratePerKg !== undefined && input.ratePerKg <= 0) {
      throw new AppError("Rate per kg must be positive", 400);
    }

    return prisma.rateCard.update({
      where: { id },
      data: input,
      include: {
        zone: { select: { id: true, name: true } },
      },
    });
  }

  async toggleActive(id: string) {
    const card = await prisma.rateCard.findUnique({ where: { id } });

    if (!card) {
      throw new AppError("Rate card not found", 404);
    }

    return prisma.rateCard.update({
      where: { id },
      data: { isActive: !card.isActive },
      include: {
        zone: { select: { id: true, name: true } },
      },
    });
  }

  async deleteRateCard(id: string) {
    const card = await prisma.rateCard.findUnique({
      where: { id },
      include: {
        _count: { select: { orders: true } },
      },
    });

    if (!card) {
      throw new AppError("Rate card not found", 404);
    }

    if (card._count.orders > 0) {
      throw new AppError(
        "Cannot delete rate card with existing orders. Deactivate it instead.",
        400
      );
    }

    await prisma.rateCard.delete({ where: { id } });
    return { message: "Rate card deleted successfully" };
  }

  // Weight Slabs
  async createWeightSlab(input: CreateWeightSlabInput) {
    if (input.ratePerKg <= 0) {
      throw new AppError("Rate per kg must be positive", 400);
    }

    if (input.maxWeight && input.maxWeight <= input.minWeight) {
      throw new AppError("Max weight must be greater than min weight", 400);
    }

    const overlapping = await prisma.weightSlab.findFirst({
      where: {
        isActive: true,
        OR: [
          {
            minWeight: { lte: input.minWeight },
            maxWeight: { gte: input.minWeight },
          },
          input.maxWeight
            ? {
                minWeight: { lte: input.maxWeight },
                maxWeight: { gte: input.maxWeight },
              }
            : {},
        ],
      },
    });

    if (overlapping) {
      throw new AppError("Weight slab overlaps with existing slab", 400);
    }

    return prisma.weightSlab.create({ data: input });
  }

  async getWeightSlabs() {
    return prisma.weightSlab.findMany({
      where: { isActive: true },
      orderBy: { minWeight: "asc" },
    });
  }

  async deleteWeightSlab(id: string) {
    const slab = await prisma.weightSlab.findUnique({ where: { id } });

    if (!slab) {
      throw new AppError("Weight slab not found", 404);
    }

    await prisma.weightSlab.update({
      where: { id },
      data: { isActive: false },
    });

    return { message: "Weight slab deactivated" };
  }
}

export default new RateCardService();
