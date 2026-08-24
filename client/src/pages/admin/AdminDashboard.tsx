import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../../utils/api";
import Navbar from "../../components/Navbar";

interface DashboardStats {
  totalOrders: number;
  activeDeliveries: number;
  delivered: number;
  failed: number;
  rescheduled: number;
  byStatus: Record<string, number>;
}

function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/admin/audit/dashboard").then((res) => {
      setStats(res.data.data);
    }).finally(() => setLoading(false));
  }, []);

  return (
    <div className="page-layout">
      <Navbar />
      <main className="page-main">
        <div className="page-header"><h1>Admin Dashboard</h1></div>

        {loading ? <p>Loading...</p> : stats && (
          <>
            <div className="stats-grid">
              <div className="stat-card blue">
                <h3>Total Orders</h3>
                <p className="stat-value">{stats.totalOrders}</p>
              </div>
              <div className="stat-card orange">
                <h3>Active Deliveries</h3>
                <p className="stat-value">{stats.activeDeliveries}</p>
              </div>
              <div className="stat-card green">
                <h3>Delivered</h3>
                <p className="stat-value">{stats.delivered}</p>
              </div>
              <div className="stat-card red">
                <h3>Failed</h3>
                <p className="stat-value">{stats.failed}</p>
              </div>
            </div>

            <div className="status-breakdown">
              <h2>Orders by Status</h2>
              <div className="status-bars">
                {Object.entries(stats.byStatus).map(([status, count]) => (
                  <div key={status} className="status-bar-row">
                    <span className="status-label">{status.replace(/_/g, " ")}</span>
                    <div className="status-bar-bg">
                      <div
                        className="status-bar-fill"
                        style={{
                          width: stats.totalOrders > 0 ? `${(count / stats.totalOrders) * 100}%` : "0%",
                        }}
                      />
                    </div>
                    <span className="status-count">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="quick-links">
              <Link to="/admin/orders" className="quick-link">Manage Orders →</Link>
              <Link to="/admin/zones" className="quick-link">Manage Zones →</Link>
              <Link to="/admin/rates" className="quick-link">Manage Rates →</Link>
              <Link to="/admin/audit" className="quick-link">View Audit Trail →</Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default AdminDashboard;
