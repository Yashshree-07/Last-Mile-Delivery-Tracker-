import { Request, Response, NextFunction } from "express";
import prisma from "../utils/prisma";

export class AuditController {
  async getAuditLog(req: Request, res: Response, next: NextFunction) {
    try {
      const { orderId, agentId, customerId, limit } = req.query;

      const where: any = {};

      if (orderId) where.orderId = orderId as string;
      if (agentId) where.actorId = agentId as string;

      const events = await prisma.trackingEvent.findMany({
        where,
        include: {
          actor: {
            select: { id: true, name: true, email: true, role: true },
          },
          order: {
            select: {
              id: true,
              orderNumber: true,
              status: true,
              customer: { select: { id: true, name: true } },
              agent: { select: { id: true, name: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: limit ? Number(limit) : 50,
      });

      res.json({ success: true, data: events });
    } catch (error) {
      next(error);
    }
  }

  async getOrderAudit(_req: Request, res: Response, next: NextFunction) {
    try {
      const orders = await prisma.order.findMany({
        include: {
          customer: { select: { id: true, name: true } },
          agent: { select: { id: true, name: true } },
          trackingEvents: {
            include: {
              actor: {
                select: { id: true, name: true, role: true },
              },
            },
            orderBy: { createdAt: "asc" },
          },
          _count: {
            select: { trackingEvents: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      res.json({ success: true, data: orders });
    } catch (error) {
      next(error);
    }
  }

  async getDashboardStats(_req: Request, res: Response, next: NextFunction) {
    try {
      const [
        totalOrders,
        createdCount,
        assignedCount,
        pickedUpCount,
        inTransitCount,
        outForDeliveryCount,
        deliveredCount,
        failedCount,
        rescheduledCount,
      ] = await Promise.all([
        prisma.order.count(),
        prisma.order.count({ where: { status: "CREATED" } }),
        prisma.order.count({ where: { status: "ASSIGNED" } }),
        prisma.order.count({ where: { status: "PICKED_UP" } }),
        prisma.order.count({ where: { status: "IN_TRANSIT" } }),
        prisma.order.count({ where: { status: "OUT_FOR_DELIVERY" } }),
        prisma.order.count({ where: { status: "DELIVERED" } }),
        prisma.order.count({ where: { status: "FAILED" } }),
        prisma.order.count({ where: { status: "RESCHEDULED" } }),
      ]);

      const activeDeliveries =
        assignedCount + pickedUpCount + inTransitCount + outForDeliveryCount;

      res.json({
        success: true,
        data: {
          totalOrders,
          activeDeliveries,
          delivered: deliveredCount,
          failed: failedCount,
          rescheduled: rescheduledCount,
          byStatus: {
            CREATED: createdCount,
            ASSIGNED: assignedCount,
            PICKED_UP: pickedUpCount,
            IN_TRANSIT: inTransitCount,
            OUT_FOR_DELIVERY: outForDeliveryCount,
            DELIVERED: deliveredCount,
            FAILED: failedCount,
            RESCHEDULED: rescheduledCount,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new AuditController();
