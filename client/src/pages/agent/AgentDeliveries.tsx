import { useState, useEffect } from "react";
import api from "../../utils/api";
import Navbar from "../../components/Navbar";

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  orderType: string;
  totalCharge: number;
  pickupAddress: string;
  pickupArea: { name: string };
  dropAddress: string;
  dropArea: { name: string };
  customer: { id: string; name: string; phone: string };
}

const NEXT_STATUS: Record<string, string> = {
  ASSIGNED: "PICKED_UP",
  PICKED_UP: "IN_TRANSIT",
  IN_TRANSIT: "OUT_FOR_DELIVERY",
  OUT_FOR_DELIVERY: "DELIVERED",
};

const STATUS_LABELS: Record<string, string> = {
  ASSIGNED: "Mark Picked Up",
  PICKED_UP: "Mark In Transit",
  IN_TRANSIT: "Mark Out for Delivery",
  OUT_FOR_DELIVERY: "Mark Delivered",
};

const FAIL_REASONS = [
  { value: "CUSTOMER_UNAVAILABLE", label: "Customer Unavailable" },
  { value: "WRONG_ADDRESS", label: "Wrong Address" },
  { value: "PACKAGE_DAMAGED", label: "Package Damaged" },
  { value: "CUSTOMER_REFUSED", label: "Customer Refused" },
  { value: "INACCESSIBLE_AREA", label: "Inaccessible Area" },
  { value: "OTHER", label: "Other" },
];

function AgentDeliveries() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [failModal, setFailModal] = useState<string | null>(null);
  const [failReason, setFailReason] = useState("");
  const [failNotes, setFailNotes] = useState("");

  const fetchOrders = () => {
    api.get("/orders/agent/assigned").then((res) => {
      setOrders(res.data.data);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { fetchOrders(); }, []);

  const handleStatusUpdate = async (orderId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;
    const nextStatus = NEXT_STATUS[order.status];
    if (!nextStatus) return;

    setUpdating(orderId);
    try {
      await api.patch(`/orders/${orderId}/status`, { status: nextStatus, notes: `Marked as ${nextStatus}` });
      fetchOrders();
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to update");
    } finally {
      setUpdating(null);
    }
  };

  const handleFail = async () => {
    if (!failModal || !failReason) return;
    setUpdating(failModal);
    try {
      await api.patch(`/orders/${failModal}/status`, {
        status: "FAILED",
        failureReason: failReason,
        notes: failNotes || undefined,
      });
      setFailModal(null);
      setFailReason("");
      setFailNotes("");
      fetchOrders();
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to mark as failed");
    } finally {
      setUpdating(null);
    }
  };

  const activeOrders = orders.filter((o) => !["DELIVERED", "FAILED", "RESCHEDULED"].includes(o.status));
  const completedOrders = orders.filter((o) => ["DELIVERED", "FAILED"].includes(o.status));

  return (
    <div className="page-layout">
      <Navbar />
      <main className="page-main">
        <div className="page-header"><h1>My Deliveries</h1></div>

        <div className="agent-stats">
          <div className="stat-card"><h3>Active</h3><p className="stat-value">{activeOrders.length}</p></div>
          <div className="stat-card"><h3>Completed</h3><p className="stat-value">{completedOrders.length}</p></div>
        </div>

        {loading ? <p>Loading...</p> : activeOrders.length === 0 && completedOrders.length === 0 ? (
          <div className="empty-state"><p>No deliveries assigned yet.</p></div>
        ) : (
          <>
            {activeOrders.length > 0 && (
              <div className="section">
                <h2>Active Deliveries</h2>
                <div className="deliveries-list">
                  {activeOrders.map((order) => (
                    <div key={order.id} className="delivery-card">
                      <div className="delivery-header">
                        <span className="order-number">{order.orderNumber}</span>
                        <span className="status-badge">{order.status.replace(/_/g, " ")}</span>
                      </div>
                      <div className="delivery-body">
                        <div className="delivery-addresses">
                          <div className="address-block">
                            <label>Pickup</label>
                            <p>{order.pickupAddress}</p>
                            <span className="area-tag">{order.pickupArea.name}</span>
                          </div>
                          <div className="address-block">
                            <label>Drop</label>
                            <p>{order.dropAddress}</p>
                            <span className="area-tag">{order.dropArea.name}</span>
                          </div>
                        </div>
                        <div className="customer-info">
                          <span>Customer: {order.customer.name}</span>
                          <span>{order.customer.phone}</span>
                        </div>
                      </div>
                      <div className="delivery-actions">
                        {NEXT_STATUS[order.status] && (
                          <button
                            className="btn btn-primary"
                            onClick={() => handleStatusUpdate(order.id)}
                            disabled={updating === order.id}
                          >
                            {updating === order.id ? "Updating..." : STATUS_LABELS[order.status]}
                          </button>
                        )}
                        <button
                          className="btn btn-danger"
                          onClick={() => setFailModal(order.id)}
                        >
                          Mark Failed
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {completedOrders.length > 0 && (
              <div className="section">
                <h2>Completed</h2>
                <div className="deliveries-list">
                  {completedOrders.map((order) => (
                    <div key={order.id} className="delivery-card completed">
                      <div className="delivery-header">
                        <span className="order-number">{order.orderNumber}</span>
                        <span className={`status-badge ${order.status === "DELIVERED" ? "delivered" : "failed"}`}>
                          {order.status}
                        </span>
                      </div>
                      <div className="delivery-body">
                        <span>{order.pickupArea.name} → {order.dropArea.name}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {failModal && (
          <div className="modal-overlay" onClick={() => setFailModal(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <h2>Mark as Failed</h2>
              <div className="form-group">
                <label>Failure Reason</label>
                <select value={failReason} onChange={(e) => setFailReason(e.target.value)}>
                  <option value="">Select reason...</option>
                  {FAIL_REASONS.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Notes (optional)</label>
                <textarea value={failNotes} onChange={(e) => setFailNotes(e.target.value)} placeholder="Additional details..." />
              </div>
              <div className="modal-actions">
                <button className="btn btn-secondary" onClick={() => setFailModal(null)}>Cancel</button>
                <button className="btn btn-danger" onClick={handleFail} disabled={!failReason || updating === failModal}>
                  {updating === failModal ? "Submitting..." : "Submit"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default AgentDeliveries;
