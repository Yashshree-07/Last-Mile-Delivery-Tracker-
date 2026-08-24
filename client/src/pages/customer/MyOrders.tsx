import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../../utils/api";
import Navbar from "../../components/Navbar";

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  orderType: string;
  paymentType: string;
  totalCharge: number;
  pickupZone: { name: string };
  dropZone: { name: string };
  agent: { id: string; name: string; phone: string } | null;
  createdAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  CREATED: "#666",
  ASSIGNED: "#4a90d9",
  PICKED_UP: "#3498db",
  IN_TRANSIT: "#9b59b6",
  OUT_FOR_DELIVERY: "#e67e22",
  DELIVERED: "#27ae60",
  FAILED: "#e74c3c",
  RESCHEDULED: "#f39c12",
};

function MyOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/orders/my-orders").then((res) => {
      setOrders(res.data.data);
    }).finally(() => setLoading(false));
  }, []);

  return (
    <div className="page-layout">
      <Navbar />
      <main className="page-main">
        <div className="page-header">
          <h1>My Orders</h1>
          <Link to="/orders/new" className="btn btn-primary">+ New Order</Link>
        </div>

        {loading ? <p>Loading...</p> : orders.length === 0 ? (
          <div className="empty-state">
            <p>No orders yet.</p>
            <Link to="/orders/new" className="btn btn-primary">Create Your First Order</Link>
          </div>
        ) : (
          <div className="orders-list">
            {orders.map((order) => (
              <Link to={`/orders/${order.id}/tracking`} key={order.id} className="order-card">
                <div className="order-card-header">
                  <span className="order-number">{order.orderNumber}</span>
                  <span className="status-badge" style={{ background: STATUS_COLORS[order.status] }}>
                    {order.status.replace(/_/g, " ")}
                  </span>
                </div>
                <div className="order-card-body">
                  <div className="order-route">
                    <span>{order.pickupZone.name}</span>
                    <span className="route-arrow">→</span>
                    <span>{order.dropZone.name}</span>
                  </div>
                  <div className="order-meta">
                    <span>{order.orderType} | {order.paymentType}</span>
                    <span className="order-price">₹{order.totalCharge}</span>
                  </div>
                  {order.agent && (
                    <div className="order-agent">Agent: {order.agent.name}</div>
                  )}
                </div>
                <div className="order-card-footer">
                  <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                  {order.status === "FAILED" && (
                    <Link to={`/orders/${order.id}/reschedule`} className="btn btn-sm btn-primary" onClick={(e) => e.stopPropagation()}>
                      Reschedule
                    </Link>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default MyOrders;
