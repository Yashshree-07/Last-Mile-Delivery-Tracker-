import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

interface OrderEmailData {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  agentName?: string;
  agentEmail?: string;
  agentPhone?: string;
  pickupAddress: string;
  dropAddress: string;
  totalCharge: number;
  status: string;
  scheduledDate?: string;
  failureReason?: string;
  notes?: string;
}

const STATUS_LABELS: Record<string, string> = {
  CREATED: "Order Placed",
  ASSIGNED: "Agent Assigned",
  PICKED_UP: "Picked Up",
  IN_TRANSIT: "In Transit",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  FAILED: "Delivery Failed",
  RESCHEDULED: "Rescheduled",
};

function buildEmail(
  subject: string,
  body: string,
  color: string = "#4a90d9"
): string {
  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f5f5f5;">
<div style="max-width:600px;margin:20px auto;background:white;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.1);">
  <div style="background:${color};color:white;padding:24px;text-align:center;">
    <h1 style="margin:0;font-size:24px;">🚚 LastMile</h1>
  </div>
  <div style="padding:24px;">
    ${body}
  </div>
  <div style="background:#f8f9fa;padding:16px;text-align:center;color:#999;font-size:12px;">
    LastMile Delivery Tracker &bull; This is an automated notification
  </div>
</div>
</body>
</html>`;
}

function statusBody(data: OrderEmailData): string {
  const statusLabel = STATUS_LABELS[data.status] || data.status;
  return `
    <h2 style="color:#1a1a2e;margin-bottom:16px;">${statusLabel}</h2>
    <p style="color:#666;margin-bottom:16px;">Hi ${data.customerName},</p>
    <p style="color:#333;margin-bottom:16px;">Your order <strong>${data.orderNumber}</strong> status has been updated.</p>
    <div style="background:#f0f7ff;border-left:4px solid #4a90d9;padding:12px 16px;margin:16px 0;border-radius:4px;">
      <strong style="color:#4a90d9;">${statusLabel}</strong>
      ${data.notes ? `<p style="color:#666;margin:8px 0 0 0;font-size:14px;">${data.notes}</p>` : ""}
    </div>
    <table style="width:100%;border-collapse:collapse;margin:16px 0;">
      <tr><td style="padding:8px 0;color:#999;">Order Number</td><td style="padding:8px 0;font-weight:600;">${data.orderNumber}</td></tr>
      <tr><td style="padding:8px 0;color:#999;">Pickup</td><td style="padding:8px 0;">${data.pickupAddress}</td></tr>
      <tr><td style="padding:8px 0;color:#999;">Drop</td><td style="padding:8px 0;">${data.dropAddress}</td></tr>
      ${data.agentName ? `<tr><td style="padding:8px 0;color:#999;">Agent</td><td style="padding:8px 0;">${data.agentName} ${data.agentPhone ? `(${data.agentPhone})` : ""}</td></tr>` : ""}
      <tr><td style="padding:8px 0;color:#999;">Total</td><td style="padding:8px 0;font-weight:600;">₹${data.totalCharge}</td></tr>
    </table>`;
}

function agentBody(data: OrderEmailData): string {
  return `
    <h2 style="color:#1a1a2e;margin-bottom:16px;">New Delivery Assignment</h2>
    <p style="color:#666;margin-bottom:16px;">Hi ${data.agentName || "Agent"},</p>
    <p style="color:#333;margin-bottom:16px;">You have been assigned order <strong>${data.orderNumber}</strong>.</p>
    <table style="width:100%;border-collapse:collapse;margin:16px 0;">
      <tr><td style="padding:8px 0;color:#999;">Order Number</td><td style="padding:8px 0;font-weight:600;">${data.orderNumber}</td></tr>
      <tr><td style="padding:8px 0;color:#999;">Pickup</td><td style="padding:8px 0;">${data.pickupAddress}</td></tr>
      <tr><td style="padding:8px 0;color:#999;">Drop</td><td style="padding:8px 0;">${data.dropAddress}</td></tr>
      <tr><td style="padding:8px 0;color:#999;">Total</td><td style="padding:8px 0;font-weight:600;">₹${data.totalCharge}</td></tr>
    </table>`;
}

export class NotificationService {
  private async send(to: string, subject: string, html: string) {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.log(`[EMAIL SKIPPED] ${subject} → ${to}`);
      return;
    }

    try {
      await transporter.sendMail({
        from: process.env.EMAIL_FROM || "LastMile <noreply@lastmile.com>",
        to,
        subject,
        html,
      });
      console.log(`[EMAIL SENT] ${subject} → ${to}`);
    } catch (error) {
      console.error(`[EMAIL FAILED] ${subject} → ${to}:`, error);
    }
  }

  async sendOrderCreated(data: OrderEmailData) {
    const html = buildEmail(
      `Order Placed - ${data.orderNumber}`,
      statusBody({ ...data, status: "CREATED" }),
      "#27ae60"
    );
    await this.send(data.customerEmail, `Order Placed - ${data.orderNumber}`, html);
  }

  async sendAgentAssigned(data: OrderEmailData) {
    const customerHtml = buildEmail(
      `Agent Assigned - ${data.orderNumber}`,
      statusBody({ ...data, status: "ASSIGNED" }),
      "#4a90d9"
    );
    await this.send(data.customerEmail, `Agent Assigned - ${data.orderNumber}`, customerHtml);

    if (data.agentEmail) {
      const agentHtml = buildEmail(
        `New Assignment - ${data.orderNumber}`,
        agentBody(data),
        "#f39c12"
      );
      await this.send(data.agentEmail, `New Assignment - ${data.orderNumber}`, agentHtml);
    }
  }

  async sendStatusUpdate(data: OrderEmailData) {
    const colors: Record<string, string> = {
      PICKED_UP: "#3498db",
      IN_TRANSIT: "#9b59b6",
      OUT_FOR_DELIVERY: "#e67e22",
      DELIVERED: "#27ae60",
      FAILED: "#e74c3c",
      RESCHEDULED: "#f39c12",
    };

    const html = buildEmail(
      `${STATUS_LABELS[data.status]} - ${data.orderNumber}`,
      statusBody(data),
      colors[data.status] || "#4a90d9"
    );
    await this.send(data.customerEmail, `${STATUS_LABELS[data.status]} - ${data.orderNumber}`, html);
  }
}

export default new NotificationService();
