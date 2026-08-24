import { OrderStatus } from "@prisma/client";

export const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  CREATED: ["ASSIGNED"],
  ASSIGNED: ["PICKED_UP", "FAILED"],
  PICKED_UP: ["IN_TRANSIT", "FAILED"],
  IN_TRANSIT: ["OUT_FOR_DELIVERY", "FAILED"],
  OUT_FOR_DELIVERY: ["DELIVERED", "FAILED"],
  DELIVERED: [],
  FAILED: ["RESCHEDULED"],
  RESCHEDULED: ["ASSIGNED"],
};

export function canTransition(
  current: OrderStatus,
  next: OrderStatus
): boolean {
  return VALID_TRANSITIONS[current].includes(next);
}

export function getValidTransitions(current: OrderStatus): OrderStatus[] {
  return VALID_TRANSITIONS[current];
}

export function getTransitionError(
  current: OrderStatus,
  next: OrderStatus
): string {
  const valid = VALID_TRANSITIONS[current];
  if (valid.length === 0) {
    return `Order is already ${current}. No further transitions allowed.`;
  }
  return `Cannot transition from ${current} to ${next}. Valid transitions: ${valid.join(", ")}`;
}
