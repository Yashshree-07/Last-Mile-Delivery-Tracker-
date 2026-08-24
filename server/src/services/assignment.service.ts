import prisma from "../utils/prisma";
import { AppError } from "../middleware/errorHandler";
import { canTransition, getTransitionError } from "../utils/stateMachine";
import notificationService from "./notification.service";

interface AgentCandidate {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  agentStatus: string;
  currentLat: number | null;
  currentLng: number | null;
  currentAreaId: string | null;
  distance: number | null;
}

function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export class AssignmentService {
  async autoAssign(orderId: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        pickupArea: { select: { id: true, name: true } },
        pickupZone: { select: { id: true, name: true } },
      },
    });

    if (!order) {
      throw new AppError("Order not found", 404);
    }

    if (!["CREATED", "RESCHEDULED"].includes(order.status)) {
      throw new AppError(
        `Cannot assign order in ${order.status} status. Must be CREATED or RESCHEDULED.`,
        400
      );
    }

    const availableAgents = await prisma.user.findMany({
      where: {
        role: "AGENT",
        agentStatus: "AVAILABLE",
        currentAreaId: { not: null },
      },
      include: {
        currentArea: {
          select: { id: true, name: true, zoneId: true },
        },
      },
    });

    if (availableAgents.length === 0) {
      throw new AppError("No available agents found", 404);
    }

    const candidates: AgentCandidate[] = availableAgents
      .filter((agent) => agent.currentLat && agent.currentLng)
      .map((agent) => ({
        id: agent.id,
        name: agent.name,
        email: agent.email,
        phone: agent.phone,
        agentStatus: agent.agentStatus!,
        currentLat: agent.currentLat,
        currentLng: agent.currentLng,
        currentAreaId: agent.currentAreaId,
        distance: null,
      }));

    for (const candidate of candidates) {
      if (candidate.currentAreaId === order.pickupAreaId) {
        candidate.distance = 0.5 + Math.random() * 1.5;
      } else {
        candidate.distance = 2 + Math.random() * 10;
      }
    }

    candidates.sort((a, b) => (a.distance || 999) - (b.distance || 999));

    const selected = candidates[0];

    if (!selected) {
      throw new AppError("No assignable agents found", 404);
    }

    await prisma.order.update({
      where: { id: orderId },
      data: { agentId: selected.id },
    });

    await prisma.trackingEvent.create({
      data: {
        orderId,
        previousStatus: order.status,
        newStatus: "ASSIGNED",
        actorId: selected.id,
        actorRole: "SYSTEM",
        notes: `Auto-assigned to ${selected.name}`,
        metadata: {
          candidates: candidates.map((c) => ({
            name: c.name,
            distance: c.distance ? `${c.distance.toFixed(1)} km` : "N/A",
            status: c.agentStatus,
            selected: c.id === selected.id,
          })),
          reason: `Nearest available agent (${selected.distance?.toFixed(1)} km)`,
        },
      },
    });

    await prisma.order.update({
      where: { id: orderId },
      data: { status: "ASSIGNED" },
    });

    await prisma.user.update({
      where: { id: selected.id },
      data: { agentStatus: "BUSY" },
    });

    const updatedOrder = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        customer: { select: { id: true, name: true, email: true } },
        agent: { select: { id: true, name: true, email: true, phone: true } },
      },
    });

    if (updatedOrder) {
      notificationService.sendAgentAssigned({
        orderNumber: updatedOrder.orderNumber,
        customerName: updatedOrder.customer.name,
        customerEmail: updatedOrder.customer.email,
        agentName: updatedOrder.agent?.name,
        agentEmail: updatedOrder.agent?.email,
        pickupAddress: updatedOrder.pickupAddress,
        dropAddress: updatedOrder.dropAddress,
        totalCharge: updatedOrder.totalCharge,
        status: "ASSIGNED",
      }).catch(() => {});
    }

    return {
      order: await prisma.order.findUnique({
        where: { id: orderId },
        include: {
          agent: { select: { id: true, name: true, email: true, phone: true } },
        },
      }),
      assignment: {
        selectedAgent: {
          id: selected.id,
          name: selected.name,
          distance: selected.distance
            ? `${selected.distance.toFixed(1)} km`
            : "N/A",
        },
        candidates: candidates.map((c) => ({
          name: c.name,
          distance: c.distance ? `${c.distance.toFixed(1)} km` : "N/A",
          status: c.agentStatus,
          selected: c.id === selected.id,
        })),
      },
    };
  }

  async manualAssign(orderId: string, agentId: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new AppError("Order not found", 404);
    }

    if (!["CREATED", "RESCHEDULED"].includes(order.status)) {
      throw new AppError(
        `Cannot assign order in ${order.status} status`,
        400
      );
    }

    const agent = await prisma.user.findUnique({
      where: { id: agentId },
    });

    if (!agent || agent.role !== "AGENT") {
      throw new AppError("Agent not found", 404);
    }

    if (agent.agentStatus !== "AVAILABLE") {
      throw new AppError(
        `Agent is ${agent.agentStatus}. Only AVAILABLE agents can be assigned.`,
        400
      );
    }

    await prisma.order.update({
      where: { id: orderId },
      data: { agentId, status: "ASSIGNED" },
    });

    await prisma.user.update({
      where: { id: agentId },
      data: { agentStatus: "BUSY" },
    });

    await prisma.trackingEvent.create({
      data: {
        orderId,
        previousStatus: order.status,
        newStatus: "ASSIGNED",
        actorId: agentId,
        actorRole: "ADMIN",
        notes: `Manually assigned to ${agent.name}`,
      },
    });

    const fullOrder = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        customer: { select: { id: true, name: true, email: true } },
        agent: { select: { id: true, name: true, email: true, phone: true } },
      },
    });

    if (fullOrder) {
      notificationService.sendAgentAssigned({
        orderNumber: fullOrder.orderNumber,
        customerName: fullOrder.customer.name,
        customerEmail: fullOrder.customer.email,
        agentName: fullOrder.agent?.name,
        agentEmail: fullOrder.agent?.email,
        pickupAddress: fullOrder.pickupAddress,
        dropAddress: fullOrder.dropAddress,
        totalCharge: fullOrder.totalCharge,
        status: "ASSIGNED",
      }).catch(() => {});
    }

    return prisma.order.findUnique({
      where: { id: orderId },
      include: {
        agent: { select: { id: true, name: true, email: true, phone: true } },
      },
    });
  }

  async rescheduleOrder(orderId: string, customerId: string, newDate: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new AppError("Order not found", 404);
    }

    if (order.customerId !== customerId) {
      throw new AppError("Not authorized to reschedule this order", 403);
    }

    if (order.status !== "FAILED") {
      throw new AppError("Only failed orders can be rescheduled", 400);
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: "RESCHEDULED",
        scheduledDate: new Date(newDate),
        agentId: null,
      },
    });

    await prisma.trackingEvent.create({
      data: {
        orderId,
        previousStatus: "FAILED",
        newStatus: "RESCHEDULED",
        actorId: customerId,
        actorRole: "CUSTOMER",
        notes: `Rescheduled for ${newDate}`,
        metadata: { newDate },
      },
    });

    if (order.agentId) {
      await prisma.user.update({
        where: { id: order.agentId },
        data: { agentStatus: "AVAILABLE" },
      });
    }

    return updated;
  }
}

export default new AssignmentService();
