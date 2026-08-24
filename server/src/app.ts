import express from "express";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import { errorHandler } from "./middleware/errorHandler";
import { swaggerSpec } from "./swagger";
import authRoutes from "./routes/auth.routes";
import zoneRoutes from "./routes/zone.routes";
import ratecardRoutes from "./routes/ratecard.routes";
import pricingRoutes from "./routes/pricing.routes";
import orderRoutes from "./routes/order.routes";
import auditRoutes from "./routes/audit.routes";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: ".swagger-ui .topbar { display: none }",
  customSiteTitle: "LastMile API Documentation",
}));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/auth", authRoutes);
app.use("/api/admin/zones", zoneRoutes);
app.use("/api/admin/rates", ratecardRoutes);
app.use("/api/pricing", pricingRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin/audit", auditRoutes);

app.use(errorHandler);

export default app;
