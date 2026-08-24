import prisma from "../utils/prisma";
import { AppError } from "../middleware/errorHandler";
import { OrderStatus, OrderType, PaymentType } from "@prisma/client";
import pricingEngine from "./pricing.service";
import { canTransition, getTransitionError } from "../utils/stateMachine";
import notificationService from "./notification.service";

interface CreateOrderInput {
  pickupAddress: string;
  pickupArea: string;
  dropAddress: string;
  dropArea: string;
  length: number;
  breadth: number;
  height: number;
  actualWeight: number;
  orderType: OrderType;
  paymentType: PaymentType;
  scheduledDate?: string;
  customerId: string;
}

interface UpdateStatusInput {
  orderId: string;
  newStatus: OrderStatus;
  actorId: string;
  actorRole: "CUSTOMER" | "AGENT" | "SYSTEM" | "ADMIN";
  notes?: string;
  failureReason?: string;
}

function generateOrderNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `LM-${timestamp}-${random}`;
}

export class OrderService {
  async createOrder(input: CreateOrderInput) {
    const pickupZone = await pricingEngine.detectZone(input.pickupArea);
    const dropZone = await pricingEngine.detectZone(input.dropArea);

    const pickupAreaRecord = await prisma.area.findFirst({
      where: {
        name: { equals: input.pickupArea, mode: "insensitive" },
        isActive: true,
      },
    });

    const dropAreaRecord = await prisma.area.findFirst({
      where: {
        name: { equals: input.dropArea, mode: "insensitive" },
        isActive: true,
      },
    });

    if (!pickupAreaRecord || !dropAreaRecord) {
      throw new AppError("Invalid pickup or drop area", 400);
    }

    const pricing = await pricingEngine.calculatePrice({
      length: input.length,
      breadth: input.breadth,
      height: input.height,
      actualWeight: input.actualWeight,
      orderType: input.orderType,
      paymentType: input.paymentType,
      pickupArea: input.pickupArea,
      dropArea: input.dropArea,
    });

    const order = await prisma.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        status: "CREATED",
        orderType: input.orderType,
        paymentType: input.paymentType,
        length: input.length,
        breadth: input.breadth,
        height: input.height,
        actualWeight: input.actualWeight,
        volumetricWeight: pricing.volumetricWeight,
        billableWeight: pricing.billableWeight,
        baseCharge: pricing.baseCharge,
        codSurcharge: pricing.codSurcharge,
        totalCharge: pricing.totalCharge,
        rateCardId: null,
        pickupAddress: input.pickupAddress,
        pickupAreaId: pickupAreaRecord.id,
        pickupZoneId: pricing.pickupZone.id,
        dropAddress: input.dropAddress,
        dropAreaId: dropAreaRecord.id,
        dropZoneId: pricing.dropZone.id,
        routeType: pricing.routeType,
        scheduledDate: input.scheduledDate
          ? new Date(input.scheduledDate)
          : null,
        customerId: input.customerId,
      },
      include: {
        pickupArea: { select: { name: true } },
        pickupZone: { select: { name: true } },
        dropArea: { select: { name: true } },
        dropZone: { select: { name: true } },
        customer: { select: { id: true, name: true, email: true } },
      },
    });

    await this.createTrackingEvent({
      orderId: order.id,
      previousStatus: null,
      newStatus: "CREATED",
      actorId: input.customerId,
      actorRole: "CUSTOMER",
      notes: "Order created",
    });

    notificationService.sendOrderCreated({
      orderNumber: order.orderNumber,
      customerName: order.customer.name,
      customerEmail: order.customer.email,
      pickupAddress: input.pickupAddress,
      dropAddress: input.dropAddress,
      totalCharge: pricing.totalCharge,
      status: "CREATED",
    }).catch(() => {});

    return {
      order,
      pricing: {
        actualWeight: pricing.actualWeight,
        volumetricWeight: pricing.volumetricWeight,
        billableWeight: pricing.billableWeight,
        pickupZone: pricing.pickupZone.name,
        dropZone: pricing.dropZone.name,
        routeType: pricing.routeType,
        ratePerKg: pricing.ratePerKg,
        baseCharge: pricing.baseCharge,
        codSurcharge: pricing.codSurcharge,
        totalCharge: pricing.totalCharge,
        rateCardName: pricing.rateCardName,
      },
    };
  }

  async getOrderById(orderId: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        pickupArea: { select: { id: true, name: true } },
        pickupZone: { select: { id: true, name: true } },
        dropArea: { select: { id: true, name: true } },
        dropZone: { select: { id: true, name: true } },
        customer: {
          select: { id: true, name: true, email: true, phone: true },
        },
        agent: {
          select: { id: true, name: true, email: true, phone: true, agentStatus: true },
        },
      },
    });

    if (!order) {
      throw new AppError("Order not found", 404);
    }

    return order;
  }

  async getOrdersByCustomer(customerId: string) {
    return prisma.order.findMany({
      where: { customerId },
      include: {
        pickupZone: { select: { name: true } },
        dropZone: { select: { name: true } },
        agent: { select: { id: true, name: true, phone: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async getOrdersByAgent(agentId: string, status?: OrderStatus) {
    const where: any = { agentId };
    if (status) where.status = status;

    return prisma.order.findMany({
      where,
      include: {
        pickupArea: { select: { name: true } },
        pickupZone: { select: { name: true } },
        dropArea: { select: { name: true } },
        dropZone: { select: { name: true } },
        customer: { select: { id: true, name: true, phone: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async updateOrderStatus(input: UpdateStatusInput) {
    const order = await prisma.order.findUnique({
      where: { id: input.orderId },
      include: {
        customer: { select: { id: true, name: true, email: true } },
        agent: { select: { id: true, name: true, email: true, phone: true } },
      },
    });

    if (!order) {
      throw new AppError("Order not found", 404);
    }

    if (!canTransition(order.status, input.newStatus)) {
      throw new AppError(getTransitionError(order.status, input.newStatus), 400);
    }

    const updatedOrder = await prisma.order.update({
      where: { id: input.orderId },
      data: {
        status: input.newStatus,
        deliveredAt: input.newStatus === "DELIVERED" ? new Date() : undefined,
      },
    });

    await this.createTrackingEvent({
      orderId: input.orderId,
      previousStatus: order.status,
      newStatus: input.newStatus,
      actorId: input.actorId,
      actorRole: input.actorRole,
      notes: input.notes,
    });

    if (input.newStatus === "ASSIGNED" && order.agentId) {
      await prisma.user.update({
        where: { id: order.agentId },
        data: { agentStatus: "BUSY" },
      });
    }

    if (
      ["DELIVERED", "FAILED"].includes(input.newStatus) &&
      order.agentId
    ) {
      await prisma.user.update({
        where: { id: order.agentId },
        data: { agentStatus: "AVAILABLE" },
      });
    }

    if (input.newStatus === "FAILED" && input.failureReason) {
      await prisma.deliveryAttempt.create({
        data: {
          orderId: input.orderId,
          agentId: input.actorId,
          status: input.newStatus,
          failureReason: input.failureReason as any,
          notes: input.notes,
          attemptNumber: 1,
        },
      });
    }

    const emailData = {
      orderNumber: order.orderNumber,
      customerName: order.customer.name,
      customerEmail: order.customer.email,
      agentName: order.agent?.name,
      agentPhone: order.agent?.phone ?? undefined,
      pickupAddress: order.pickupAddress,
      dropAddress: order.dropAddress,
      totalCharge: order.totalCharge,
      status: input.newStatus,
      notes: input.notes,
      failureReason: input.failureReason,
    };

    notificationService.sendStatusUpdate(emailData).catch(() => {});

    return updatedOrder;
  }

  async getTrackingTimeline(orderId: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, orderNumber: true, status: true },
    });

    if (!order) {
      throw new AppError("Order not found", 404);
    }

    const events = await prisma.trackingEvent.findMany({
      where: { orderId },
      include: {
        actor: {
          select: { id: true, name: true, role: true },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return {
      order,
      timeline: events.map((e) => ({
        id: e.id,
        previousStatus: e.previousStatus,
        newStatus: e.newStatus,
        actor: e.actor
          ? { name: e.actor.name, role: e.actorRole }
          : { name: "System", role: e.actorRole },
        notes: e.notes,
        metadata: e.metadata,
        timestamp: e.createdAt,
      })),
    };
  }

  async getAllOrders(filters: {
    status?: OrderStatus;
    zoneId?: string;
    agentId?: string;
    search?: string;
  }) {
    const where: any = {};

    if (filters.status) where.status = filters.status;
    if (filters.zoneId) {
      where.OR = [
        { pickupZoneId: filters.zoneId },
        { dropZoneId: filters.zoneId },
      ];
    }
    if (filters.agentId) where.agentId = filters.agentId;
    if (filters.search) {
      where.OR = [
        { orderNumber: { contains: filters.search, mode: "insensitive" } },
        {
          customer: {
            name: { contains: filters.search, mode: "insensitive" },
          },
        },
      ];
    }

    return prisma.order.findMany({
      where,
      include: {
        pickupZone: { select: { name: true } },
        dropZone: { select: { name: true } },
        customer: { select: { id: true, name: true } },
        agent: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  private async createTrackingEvent(data: {
    orderId: string;
    previousStatus: OrderStatus | null;
    newStatus: OrderStatus;
    actorId: string;
    actorRole: "CUSTOMER" | "AGENT" | "SYSTEM" | "ADMIN";
    notes?: string;
    metadata?: any;
  }) {
    return prisma.trackingEvent.create({
      data: {
        orderId: data.orderId,
        previousStatus: data.previousStatus,
        newStatus: data.newStatus,
        actorId: data.actorId,
        actorRole: data.actorRole,
        notes: data.notes,
        metadata: data.metadata,
      },
    });
  }
}

export default new OrderService();
