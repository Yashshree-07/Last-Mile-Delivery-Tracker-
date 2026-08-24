import { canTransition, getValidTransitions, getTransitionError } from "../utils/stateMachine";

describe("State Machine", () => {
  describe("canTransition", () => {
    it("CREATED → ASSIGNED (valid)", () => {
      expect(canTransition("CREATED", "ASSIGNED")).toBe(true);
    });

    it("CREATED → PICKED_UP (invalid)", () => {
      expect(canTransition("CREATED", "PICKED_UP")).toBe(false);
    });

    it("ASSIGNED → PICKED_UP (valid)", () => {
      expect(canTransition("ASSIGNED", "PICKED_UP")).toBe(true);
    });

    it("ASSIGNED → FAILED (valid)", () => {
      expect(canTransition("ASSIGNED", "FAILED")).toBe(true);
    });

    it("PICKED_UP → IN_TRANSIT (valid)", () => {
      expect(canTransition("PICKED_UP", "IN_TRANSIT")).toBe(true);
    });

    it("PICKED_UP → DELIVERED (invalid, skip steps)", () => {
      expect(canTransition("PICKED_UP", "DELIVERED")).toBe(false);
    });

    it("IN_TRANSIT → OUT_FOR_DELIVERY (valid)", () => {
      expect(canTransition("IN_TRANSIT", "OUT_FOR_DELIVERY")).toBe(true);
    });

    it("OUT_FOR_DELIVERY → DELIVERED (valid)", () => {
      expect(canTransition("OUT_FOR_DELIVERY", "DELIVERED")).toBe(true);
    });

    it("OUT_FOR_DELIVERY → FAILED (valid)", () => {
      expect(canTransition("OUT_FOR_DELIVERY", "FAILED")).toBe(true);
    });

    it("DELIVERED → any (invalid, terminal state)", () => {
      expect(canTransition("DELIVERED", "IN_TRANSIT")).toBe(false);
      expect(canTransition("DELIVERED", "FAILED")).toBe(false);
      expect(canTransition("DELIVERED", "ASSIGNED")).toBe(false);
    });

    it("FAILED → RESCHEDULED (valid)", () => {
      expect(canTransition("FAILED", "RESCHEDULED")).toBe(true);
    });

    it("FAILED → DELIVERED (invalid)", () => {
      expect(canTransition("FAILED", "DELIVERED")).toBe(false);
    });

    it("RESCHEDULED → ASSIGNED (valid)", () => {
      expect(canTransition("RESCHEDULED", "ASSIGNED")).toBe(true);
    });

    it("RESCHEDULED → PICKED_UP (invalid)", () => {
      expect(canTransition("RESCHEDULED", "PICKED_UP")).toBe(false);
    });
  });

  describe("getValidTransitions", () => {
    it("CREATED can only go to ASSIGNED", () => {
      expect(getValidTransitions("CREATED")).toEqual(["ASSIGNED"]);
    });

    it("ASSIGNED can go to PICKED_UP or FAILED", () => {
      expect(getValidTransitions("ASSIGNED")).toEqual(["PICKED_UP", "FAILED"]);
    });

    it("DELIVERED has no valid transitions", () => {
      expect(getValidTransitions("DELIVERED")).toEqual([]);
    });

    it("FAILED can only go to RESCHEDULED", () => {
      expect(getValidTransitions("FAILED")).toEqual(["RESCHEDULED"]);
    });
  });

  describe("getTransitionError", () => {
    it("returns correct error for invalid transition", () => {
      const error = getTransitionError("CREATED", "PICKED_UP");
      expect(error).toContain("CREATED");
      expect(error).toContain("PICKED_UP");
    });

    it("returns terminal state message", () => {
      const error = getTransitionError("DELIVERED", "FAILED");
      expect(error).toContain("already DELIVERED");
      expect(error).toContain("No further transitions");
    });
  });
});
