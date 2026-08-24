import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../../utils/api";
import Navbar from "../../components/Navbar";
import TrackingTimeline from "../../components/TrackingTimeline";

interface OrderData {
  id: string;
  orderNumber: string;
  status: string;
  orderType: string;
  paymentType: string;
  totalCharge: number;
  baseCharge: number;
  codSurcharge: number;
  actualWeight: number;
  volumetricWeight: number;
  billableWeight: number;
  pickupAddress: string;
  pickupArea: { name: string };
  pickupZone: { name: string };
  dropAddress: string;
  dropArea: { name: string };
  dropZone: { name: string };
  routeType: string;
  agent: { id: string; name: string; phone: string } | null;
  createdAt: string;
  deliveredAt: string | null;
}

interface TimelineEvent {
  id: string;
  previousStatus: string | null;
  newStatus: string;
  actor: { name: string; role: string };
  notes: string | null;
  metadata: any;
  timestamp: string;
}

function Tracking() {
  const { id } = useParams();
  const [order, setOrder] = useState<OrderData | null>(null);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      api.get(`/orders/${id}`),
      api.get(`/orders/${id}/tracking`),
    ]).then(([orderRes, trackRes]) => {
      setOrder(orderRes.data.data);
      setTimeline(trackRes.data.data.timeline);
    }).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="page-layout"><Navbar /><main className="page-main">Loading...</main></div>;
  if (!order) return <div className="page-layout"><Navbar /><main className="page-main">Order not found</main></div>;

  return (
    <div className="page-layout">
      <Navbar />
      <main className="page-main">
        <div className="page-header">
          <div>
            <h1>Order {order.orderNumber}</h1>
            <p className="subtitle">{order.status.replace(/_/g, " ")}</p>
          </div>
          <Link to="/orders" className="btn btn-secondary">← Back to Orders</Link>
        </div>

        <div className="tracking-grid">
          <div className="tracking-left">
            <div className="card">
              <h3>Delivery Timeline</h3>
              <TrackingTimeline events={timeline} currentStatus={order.status} />
            </div>
          </div>

          <div className="tracking-right">
            <div className="card">
              <h3>Order Details</h3>
              <div className="detail-grid">
                <div className="detail-row"><span>Type</span><span>{order.orderType}</span></div>
                <div className="detail-row"><span>Payment</span><span>{order.paymentType}</span></div>
                <div className="detail-row"><span>Route</span><span>{order.routeType === "INTRA_ZONE" ? "Intra-Zone" : "Inter-Zone"}</span></div>
                <div className="detail-row"><span>Created</span><span>{new Date(order.createdAt).toLocaleString()}</span></div>
                {order.deliveredAt && <div className="detail-row"><span>Delivered</span><span>{new Date(order.deliveredAt).toLocaleString()}</span></div>}
              </div>
            </div>

            <div className="card">
              <h3>Addresses</h3>
              <div className="address-block">
                <label>Pickup</label>
                <p>{order.pickupAddress}</p>
                <span className="area-tag">{order.pickupArea.name} — {order.pickupZone.name}</span>
              </div>
              <div className="address-block">
                <label>Drop</label>
                <p>{order.dropAddress}</p>
                <span className="area-tag">{order.dropArea.name} — {order.dropZone.name}</span>
              </div>
            </div>

            <div className="card">
              <h3>Package</h3>
              <div className="detail-grid">
                <div className="detail-row"><span>Dimensions</span><span>{order.actualWeight} kg actual</span></div>
                <div className="detail-row"><span>Volumetric</span><span>{order.volumetricWeight} kg</span></div>
                <div className="detail-row"><span>Billable</span><span>{order.billableWeight} kg</span></div>
              </div>
            </div>

            <div className="card">
              <h3>Pricing</h3>
              <div className="detail-grid">
                <div className="detail-row"><span>Base Charge</span><span>₹{order.baseCharge}</span></div>
                <div className="detail-row"><span>COD Surcharge</span><span>₹{order.codSurcharge}</span></div>
                <div className="detail-row highlight"><span>Total</span><span>₹{order.totalCharge}</span></div>
              </div>
            </div>

            {order.agent && (
              <div className="card">
                <h3>Assigned Agent</h3>
                <div className="agent-info">
                  <div className="agent-avatar">{order.agent.name.charAt(0)}</div>
                  <div>
                    <p className="agent-name">{order.agent.name}</p>
                    <p className="agent-phone">{order.agent.phone}</p>
                  </div>
                </div>
              </div>
            )}

            {order.status === "FAILED" && (
              <Link to={`/orders/${order.id}/reschedule`} className="btn btn-primary btn-lg">
                Reschedule Delivery
              </Link>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default Tracking;
