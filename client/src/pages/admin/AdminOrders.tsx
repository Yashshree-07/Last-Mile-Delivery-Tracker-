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
  customer: { id: string; name: string };
  agent: { id: string; name: string } | null;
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

function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const fetchOrders = () => {
    const params: any = {};
    if (search) params.search = search;
    if (statusFilter) params.status = statusFilter;
    api.get("/admin/audit/orders", { params }).then((res) => {
      setOrders(res.data.data);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { fetchOrders(); }, [search, statusFilter]);

  const handleAutoAssign = async (orderId: string) => {
    try {
      await api.post(`/orders/${orderId}/auto-assign`);
      fetchOrders();
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to auto-assign");
    }
  };

  return (
    <div className="page-layout">
      <Navbar />
      <main className="page-main">
        <div className="page-header"><h1>Order Management</h1></div>

        <div className="filters">
          <input
            type="text"
            placeholder="Search by order number or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-input"
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            {Object.keys(STATUS_COLORS).map((s) => (
              <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
            ))}
          </select>
        </div>

        {loading ? <p>Loading...</p> : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Status</th>
                  <th>Type</th>
                  <th>Route</th>
                  <th>Customer</th>
                  <th>Agent</th>
                  <th>Total</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <Link to={`/orders/${order.id}/tracking`} className="link">
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td>
                      <span className="status-badge" style={{ background: STATUS_COLORS[order.status] }}>
                        {order.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td>{order.orderType}</td>
                    <td>{order.pickupZone.name} → {order.dropZone.name}</td>
                    <td>{order.customer.name}</td>
                    <td>{order.agent?.name || "—"}</td>
                    <td>₹{order.totalCharge}</td>
                    <td>
                      {!order.agent && ["CREATED", "RESCHEDULED"].includes(order.status) && (
                        <button className="btn btn-sm btn-primary" onClick={() => handleAutoAssign(order.id)}>
                          Auto-Assign
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}

export default AdminOrders;
