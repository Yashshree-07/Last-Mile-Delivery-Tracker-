import { Request } from "express";
import { User as PrismaUser } from "@prisma/client";

export type UserRole = "CUSTOMER" | "AGENT" | "ADMIN";

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: UserRole;
  };
}

export interface JwtPayload {
  id: string;
  email: string;
  role: UserRole;
}

export type DeliveryStatus =
  | "CREATED"
  | "ASSIGNED"
  | "PICKED_UP"
  | "IN_TRANSIT"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "FAILED"
  | "RESCHEDULED";

export interface PriceBreakdown {
  actualWeight: number;
  volumetricWeight: number;
  billableWeight: number;
  pickupZone: string;
  dropZone: string;
  routeType: "INTRA_ZONE" | "INTER_ZONE";
  ratePerKg: number;
  baseCharge: number;
  codSurcharge: number;
  totalCharge: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}
