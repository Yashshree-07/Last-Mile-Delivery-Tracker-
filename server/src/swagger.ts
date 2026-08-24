import swaggerJsdoc from "swagger-jsdoc";

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "LastMile Delivery Tracker API",
      version: "1.0.0",
      description: "A logistics management platform for delivery order tracking, pricing, and agent assignment.",
      contact: { name: "LastMile Team" },
    },
    servers: [{ url: "http://localhost:5000", description: "Development" }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
      schemas: {
        User: {
          type: "object",
          properties: {
            id: { type: "string" },
            email: { type: "string" },
            name: { type: "string" },
            role: { type: "string", enum: ["CUSTOMER", "AGENT", "ADMIN"] },
          },
        },
        Order: {
          type: "object",
          properties: {
            id: { type: "string" },
            orderNumber: { type: "string", example: "LM-MT70SGAR-EYE5" },
            status: { type: "string", enum: ["CREATED", "ASSIGNED", "PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED", "FAILED", "RESCHEDULED"] },
            orderType: { type: "string", enum: ["B2B", "B2C"] },
            paymentType: { type: "string", enum: ["PREPAID", "COD"] },
            totalCharge: { type: "number", example: 960 },
            pickupAddress: { type: "string" },
            dropAddress: { type: "string" },
            routeType: { type: "string", enum: ["INTRA_ZONE", "INTER_ZONE"] },
          },
        },
        PriceBreakdown: {
          type: "object",
          properties: {
            actualWeight: { type: "number", example: 8 },
            volumetricWeight: { type: "number", example: 12 },
            billableWeight: { type: "number", example: 12 },
            pickupZone: { type: "string", example: "Zone A - Vellore" },
            dropZone: { type: "string", example: "Zone B - Chennai" },
            routeType: { type: "string", example: "INTER_ZONE" },
            ratePerKg: { type: "number", example: 80 },
            baseCharge: { type: "number", example: 960 },
            codSurcharge: { type: "number", example: 0 },
            totalCharge: { type: "number", example: 960 },
            rateCardName: { type: "string", example: "B2B Inter-Zone" },
          },
        },
        TrackingEvent: {
          type: "object",
          properties: {
            id: { type: "string" },
            previousStatus: { type: "string", nullable: true },
            newStatus: { type: "string" },
            actor: {
              type: "object",
              properties: {
                name: { type: "string" },
                role: { type: "string" },
              },
            },
            notes: { type: "string", nullable: true },
            timestamp: { type: "string", format: "date-time" },
          },
        },
        Zone: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string", example: "Zone A - Vellore" },
            isActive: { type: "boolean" },
            areas: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  name: { type: "string" },
                },
              },
            },
          },
        },
        RateCard: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            orderType: { type: "string", enum: ["B2B", "B2C"] },
            routeType: { type: "string", enum: ["INTRA_ZONE", "INTER_ZONE"] },
            ratePerKg: { type: "number" },
            minCharge: { type: "number" },
            codSurcharge: { type: "number" },
            isActive: { type: "boolean" },
          },
        },
        Error: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            error: { type: "string" },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ["./src/routes/*.ts"],
};

export const swaggerSpec = swaggerJsdoc(options);
