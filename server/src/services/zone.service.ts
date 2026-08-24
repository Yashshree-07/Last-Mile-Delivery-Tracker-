import prisma from "../utils/prisma";
import { AppError } from "../middleware/errorHandler";

interface CreateZoneInput {
  name: string;
}

interface UpdateZoneInput {
  name?: string;
  isActive?: boolean;
}

interface CreateAreaInput {
  name: string;
  zoneId: string;
}

export class ZoneService {
  async createZone(input: CreateZoneInput) {
    const existing = await prisma.zone.findUnique({
      where: { name: input.name },
    });

    if (existing) {
      throw new AppError("Zone with this name already exists", 400);
    }

    return prisma.zone.create({
      data: { name: input.name },
      include: { areas: true },
    });
  }

  async getZones() {
    return prisma.zone.findMany({
      include: {
        areas: {
          where: { isActive: true },
          select: { id: true, name: true },
        },
        _count: {
          select: { areas: true },
        },
      },
      orderBy: { name: "asc" },
    });
  }

  async getZoneById(id: string) {
    const zone = await prisma.zone.findUnique({
      where: { id },
      include: {
        areas: {
          where: { isActive: true },
          select: { id: true, name: true },
        },
        rateCards: {
          where: { isActive: true },
          select: { id: true, name: true, orderType: true, routeType: true, ratePerKg: true, codSurcharge: true },
        },
      },
    });

    if (!zone) {
      throw new AppError("Zone not found", 404);
    }

    return zone;
  }

  async updateZone(id: string, input: UpdateZoneInput) {
    const zone = await prisma.zone.findUnique({ where: { id } });

    if (!zone) {
      throw new AppError("Zone not found", 404);
    }

    if (input.name && input.name !== zone.name) {
      const existing = await prisma.zone.findUnique({
        where: { name: input.name },
      });
      if (existing) {
        throw new AppError("Zone with this name already exists", 400);
      }
    }

    return prisma.zone.update({
      where: { id },
      data: input,
      include: { areas: true },
    });
  }

  async deleteZone(id: string) {
    const zone = await prisma.zone.findUnique({
      where: { id },
      include: {
        _count: {
          select: { pickupOrders: true, dropOrders: true },
        },
      },
    });

    if (!zone) {
      throw new AppError("Zone not found", 404);
    }

    if (zone._count.pickupOrders > 0 || zone._count.dropOrders > 0) {
      throw new AppError(
        "Cannot delete zone with existing orders. Deactivate it instead.",
        400
      );
    }

    await prisma.area.deleteMany({ where: { zoneId: id } });
    await prisma.rateCard.deleteMany({ where: { zoneId: id } });
    await prisma.zone.delete({ where: { id } });

    return { message: "Zone deleted successfully" };
  }

  async addAreaToZone(input: CreateAreaInput) {
    const zone = await prisma.zone.findUnique({ where: { id: input.zoneId } });

    if (!zone) {
      throw new AppError("Zone not found", 404);
    }

    const existingArea = await prisma.area.findFirst({
      where: { name: input.name, zoneId: input.zoneId },
    });

    if (existingArea) {
      throw new AppError("Area already exists in this zone", 400);
    }

    const duplicateInOtherZone = await prisma.area.findFirst({
      where: { name: input.name, zoneId: { not: input.zoneId } },
    });

    if (duplicateInOtherZone) {
      throw new AppError(
        "Area with this name already exists in another zone",
        400
      );
    }

    return prisma.area.create({
      data: { name: input.name, zoneId: input.zoneId },
      include: { zone: { select: { name: true } } },
    });
  }

  async removeAreaFromZone(areaId: string) {
    const area = await prisma.area.findUnique({
      where: { id: areaId },
      include: {
        _count: {
          select: { pickupOrders: true, dropOrders: true, agents: true },
        },
      },
    });

    if (!area) {
      throw new AppError("Area not found", 404);
    }

    if (area._count.pickupOrders > 0 || area._count.dropOrders > 0) {
      throw new AppError(
        "Cannot delete area with existing orders. Deactivate it instead.",
        400
      );
    }

    await prisma.area.update({
      where: { id: areaId },
      data: { isActive: false },
    });

    return { message: "Area removed from zone" };
  }

  async getAreaZoneMapping(areaName: string) {
    const area = await prisma.area.findFirst({
      where: { name: { equals: areaName, mode: "insensitive" }, isActive: true },
      include: {
        zone: {
          select: { id: true, name: true },
        },
      },
    });

    if (!area) {
      throw new AppError(`No zone found for area: ${areaName}`, 404);
    }

    return {
      area: area.name,
      zone: area.zone,
    };
  }
}

export default new ZoneService();
