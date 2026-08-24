import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "test-secret";

describe("Authentication Utilities", () => {
  describe("Password hashing", () => {
    it("hashes password correctly", async () => {
      const password = "testpassword123";
      const hash = await bcrypt.hash(password, 12);
      expect(hash).not.toBe(password);
      expect(hash.length).toBeGreaterThan(20);
    });

    it("verifies correct password", async () => {
      const password = "testpassword123";
      const hash = await bcrypt.hash(password, 12);
      const isValid = await bcrypt.compare(password, hash);
      expect(isValid).toBe(true);
    });

    it("rejects incorrect password", async () => {
      const password = "testpassword123";
      const hash = await bcrypt.hash(password, 12);
      const isValid = await bcrypt.compare("wrongpassword", hash);
      expect(isValid).toBe(false);
    });
  });

  describe("JWT tokens", () => {
    it("creates valid token", () => {
      const payload = { id: "user-123", email: "test@test.com", role: "CUSTOMER" };
      const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
      expect(token).toBeTruthy();
      expect(token.split(".")).toHaveLength(3);
    });

    it("verifies valid token", () => {
      const payload = { id: "user-123", email: "test@test.com", role: "CUSTOMER" };
      const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      expect(decoded.id).toBe("user-123");
      expect(decoded.email).toBe("test@test.com");
      expect(decoded.role).toBe("CUSTOMER");
    });

    it("rejects invalid token", () => {
      expect(() => {
        jwt.verify("invalid-token", JWT_SECRET);
      }).toThrow();
    });

    it("rejects token with wrong secret", () => {
      const payload = { id: "user-123", email: "test@test.com", role: "CUSTOMER" };
      const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
      expect(() => {
        jwt.verify(token, "wrong-secret");
      }).toThrow();
    });
  });

  describe("Order number generation", () => {
    it("generates unique order numbers", () => {
      const numbers = new Set<string>();
      for (let i = 0; i < 100; i++) {
        const timestamp = Date.now().toString(36).toUpperCase();
        const random = Math.random().toString(36).substring(2, 6).toUpperCase();
        numbers.add(`LM-${timestamp}-${random}`);
      }
      expect(numbers.size).toBe(100);
    });
  });
});
