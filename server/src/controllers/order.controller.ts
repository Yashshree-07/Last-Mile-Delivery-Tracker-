import { Request, Response, NextFunction } from "express";
import { AuthRequest } from "../types";
import orderService from "../services/order.service";
import assignmentService from "../services/assignment.service";

export class OrderController {
  async createOrder(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const {
        pickupAddress,
        pickupArea,
        dropAddress,
        dropArea,
        length,
        breadth,
        height,
        actualWeight,
        orderType,
        paymentType,
        scheduledDate,
      } = req.body;

      if (
        !pickupAddress ||
        !pickupArea ||
        !dropAddress ||
        !dropArea ||
        !length ||
        !breadth ||
        !height ||
        !actualWeight ||
        !orderType ||
        !paymentType
      ) {
        return res.status(400).json({
          success: false,
          error: "All fields required: pickupAddress, pickupArea, dropAddress, dropArea, length, breadth, height, actualWeight, orderType, paymentType",
        });
      }

      const result = await orderService.createOrder({
        pickupAddress,
        pickupArea,
        dropAddress,
        dropArea,
        length: Number(length),
        breadth: Number(breadth),
        height: Number(height),
        actualWeight: Number(actualWeight),
        orderType,
        paymentType,
        scheduledDate,
        customerId: req.user!.id,
      });

      res.status(201).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  async getOrder(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const order = await orderService.getOrderById(req.params.id);

      if (
        req.user!.role === "CUSTOMER" &&
        order.customerId !== req.user!.id
      ) {
        return res.status(403).json({
          success: false,
          error: "Not authorized to view this order",
        });
      }

      if (
        req.user!.role === "AGENT" &&
        order.agentId !== req.user!.id
      ) {
        return res.status(403).json({
          success: false,
          error: "Not authorized to view this order",
        });
      }

      res.json({ success: true, data: order });
    } catch (error) {
      next(error);
    }
  }

  async getMyOrders(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const orders = await orderService.getOrdersByCustomer(req.user!.id);
      res.json({ success: true, data: orders });
    } catch (error) {
      next(error);
    }
  }

  async getAgentOrders(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { status } = req.query;
      const orders = await orderService.getOrdersByAgent(
        req.user!.id,
        status as any
      );
      res.json({ success: true, data: orders });
    } catch (error) {
      next(error);
    }
  }

  async getAllOrders(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { status, zoneId, agentId, search } = req.query;
      const orders = await orderService.getAllOrders({
        status: status as any,
        zoneId: zoneId as string,
        agentId: agentId as string,
        search: search as string,
      });
      res.json({ success: true, data: orders });
    } catch (error) {
      next(error);
    }
  }

  async getTracking(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const timeline = await orderService.getTrackingTimeline(req.params.id);
      res.json({ success: true, data: timeline });
    } catch (error) {
      next(error);
    }
  }

  async updateStatus(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { status, notes, failureReason } = req.body;

      if (!status) {
        return res.status(400).json({
          success: false,
          error: "Status is required",
        });
      }

      const validStatuses = [
        "PICKED_UP",
        "IN_TRANSIT",
        "OUT_FOR_DELIVERY",
        "DELIVERED",
        "FAILED",
      ];

      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          error: `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
        });
      }

      if (status === "FAILED" && !failureReason) {
        return res.status(400).json({
          success: false,
          error: "failureReason is required when marking as FAILED",
        });
      }

      const order = await orderService.getOrderById(req.params.id);

      if (req.user!.role === "AGENT" && order.agentId !== req.user!.id) {
        return res.status(403).json({
          success: false,
          error: "Not authorized to update this order",
        });
      }

      const updated = await orderService.updateOrderStatus({
        orderId: req.params.id,
        newStatus: status,
        actorId: req.user!.id,
        actorRole: req.user!.role as any,
        notes,
        failureReason,
      });

      res.json({ success: true, data: updated });
    } catch (error) {
      next(error);
    }
  }

  async autoAssign(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const result = await assignmentService.autoAssign(req.params.id);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  async manualAssign(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { agentId } = req.body;

      if (!agentId) {
        return res.status(400).json({
          success: false,
          error: "agentId is required",
        });
      }

      const order = await assignmentService.manualAssign(
        req.params.id,
        agentId
      );
      res.json({ success: true, data: order });
    } catch (error) {
      next(error);
    }
  }

  async reschedule(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { scheduledDate } = req.body;

      if (!scheduledDate) {
        return res.status(400).json({
          success: false,
          error: "scheduledDate is required",
        });
      }

      const order = await assignmentService.rescheduleOrder(
        req.params.id,
        req.user!.id,
        scheduledDate
      );

      res.json({ success: true, data: order });
    } catch (error) {
      next(error);
    }
  }
}

export default new OrderController();
