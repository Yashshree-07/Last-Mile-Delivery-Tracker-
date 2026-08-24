import { PricingEngine } from "../services/pricing.service";

const engine = new PricingEngine();

describe("Pricing Engine", () => {
  describe("calculateVolumetricWeight", () => {
    it("50×40×30 = 12 kg", () => {
      expect(engine.calculateVolumetricWeight(50, 40, 30)).toBe(12);
    });

    it("30×20×10 = 1.2 kg", () => {
      expect(engine.calculateVolumetricWeight(30, 20, 10)).toBe(1.2);
    });

    it("10×10×10 = 0.2 kg", () => {
      expect(engine.calculateVolumetricWeight(10, 10, 10)).toBe(0.2);
    });

    it("100×50×20 = 20 kg", () => {
      expect(engine.calculateVolumetricWeight(100, 50, 20)).toBe(20);
    });
  });

  describe("validateInput (via calculatePrice)", () => {
    it("rejects zero length", async () => {
      await expect(
        engine.calculatePrice({
          length: 0, breadth: 20, height: 10,
          actualWeight: 5, orderType: "B2B", paymentType: "PREPAID",
          pickupArea: "Katpadi", dropArea: "Ranipet",
        })
      ).rejects.toThrow("dimensions must be positive");
    });

    it("rejects negative weight", async () => {
      await expect(
        engine.calculatePrice({
          length: 30, breadth: 20, height: 10,
          actualWeight: -5, orderType: "B2B", paymentType: "PREPAID",
          pickupArea: "Katpadi", dropArea: "Ranipet",
        })
      ).rejects.toThrow("weight must be positive");
    });

    it("rejects invalid order type", async () => {
      await expect(
        engine.calculatePrice({
          length: 30, breadth: 20, height: 10,
          actualWeight: 5, orderType: "B2X" as any, paymentType: "PREPAID",
          pickupArea: "Katpadi", dropArea: "Ranipet",
        })
      ).rejects.toThrow("Order type must be B2B or B2C");
    });

    it("rejects invalid payment type", async () => {
      await expect(
        engine.calculatePrice({
          length: 30, breadth: 20, height: 10,
          actualWeight: 5, orderType: "B2B", paymentType: "BITCOIN" as any,
          pickupArea: "Katpadi", dropArea: "Ranipet",
        })
      ).rejects.toThrow("Payment type must be PREPAID or COD");
    });

    it("rejects empty pickup area", async () => {
      await expect(
        engine.calculatePrice({
          length: 30, breadth: 20, height: 10,
          actualWeight: 5, orderType: "B2B", paymentType: "PREPAID",
          pickupArea: "", dropArea: "Ranipet",
        })
      ).rejects.toThrow("Pickup and drop areas are required");
    });
  });

  describe("Billable weight logic", () => {
    it("uses volumetric when larger (50×40×30, 8kg actual)", async () => {
      const result = await engine.calculatePrice({
        length: 50, breadth: 40, height: 30,
        actualWeight: 8, orderType: "B2B", paymentType: "PREPAID",
        pickupArea: "Katpadi", dropArea: "Ranipet",
      });
      expect(result.volumetricWeight).toBe(12);
      expect(result.billableWeight).toBe(12);
    });

    it("uses actual when larger (20×15×10, 15kg actual)", async () => {
      const result = await engine.calculatePrice({
        length: 20, breadth: 15, height: 10,
        actualWeight: 15, orderType: "B2B", paymentType: "PREPAID",
        pickupArea: "Katpadi", dropArea: "Tambaram",
      });
      expect(result.volumetricWeight).toBe(0.6);
      expect(result.billableWeight).toBe(15);
    });
  });

  describe("Route type detection", () => {
    it("detects intra-zone (same zone areas)", async () => {
      const result = await engine.calculatePrice({
        length: 30, breadth: 20, height: 10,
        actualWeight: 5, orderType: "B2B", paymentType: "PREPAID",
        pickupArea: "Katpadi", dropArea: "Ranipet",
      });
      expect(result.routeType).toBe("INTRA_ZONE");
      expect(result.pickupZone.name).toBe(result.dropZone.name);
    });

    it("detects inter-zone (different zones)", async () => {
      const result = await engine.calculatePrice({
        length: 30, breadth: 20, height: 10,
        actualWeight: 5, orderType: "B2B", paymentType: "PREPAID",
        pickupArea: "Katpadi", dropArea: "Tambaram",
      });
      expect(result.routeType).toBe("INTER_ZONE");
    });
  });

  describe("COD surcharge", () => {
    it("adds COD surcharge for COD orders", async () => {
      const result = await engine.calculatePrice({
        length: 30, breadth: 20, height: 10,
        actualWeight: 5, orderType: "B2C", paymentType: "COD",
        pickupArea: "Katpadi", dropArea: "Tambaram",
      });
      expect(result.codSurcharge).toBeGreaterThan(0);
    });

    it("no COD surcharge for prepaid", async () => {
      const result = await engine.calculatePrice({
        length: 30, breadth: 20, height: 10,
        actualWeight: 5, orderType: "B2C", paymentType: "PREPAID",
        pickupArea: "Katpadi", dropArea: "Tambaram",
      });
      expect(result.codSurcharge).toBe(0);
    });
  });

  describe("Rate card lookup", () => {
    it("B2B intra-zone uses correct rate", async () => {
      const result = await engine.calculatePrice({
        length: 30, breadth: 20, height: 10,
        actualWeight: 5, orderType: "B2B", paymentType: "PREPAID",
        pickupArea: "Katpadi", dropArea: "Ranipet",
      });
      expect(result.ratePerKg).toBe(50);
      expect(result.rateCardName).toBe("B2B Intra-Zone");
    });

    it("B2C inter-zone uses correct rate", async () => {
      const result = await engine.calculatePrice({
        length: 30, breadth: 20, height: 10,
        actualWeight: 5, orderType: "B2C", paymentType: "PREPAID",
        pickupArea: "Katpadi", dropArea: "Tambaram",
      });
      expect(result.ratePerKg).toBe(65);
      expect(result.rateCardName).toBe("B2C Inter-Zone");
    });
  });

  describe("Unknown area", () => {
    it("rejects unknown pickup area", async () => {
      await expect(
        engine.calculatePrice({
          length: 30, breadth: 20, height: 10,
          actualWeight: 5, orderType: "B2B", paymentType: "PREPAID",
          pickupArea: "NonExistent", dropArea: "Katpadi",
        })
      ).rejects.toThrow("No zone found for area");
    });

    it("rejects unknown drop area", async () => {
      await expect(
        engine.calculatePrice({
          length: 30, breadth: 20, height: 10,
          actualWeight: 5, orderType: "B2B", paymentType: "PREPAID",
          pickupArea: "Katpadi", dropArea: "NonExistent",
        })
      ).rejects.toThrow("No zone found for area");
    });
  });
});
