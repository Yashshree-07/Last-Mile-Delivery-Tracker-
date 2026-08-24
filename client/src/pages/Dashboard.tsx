import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import api from "../utils/api";

function Dashboard() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) navigate("/login");
  }, [user, loading, navigate]);

  if (loading || !user) return null;

  if (user.role === "CUSTOMER") return <CustomerDashboard />;
  if (user.role === "AGENT") return <AgentDashboard />;
  return <AdminDashboardHome />;
}

function CustomerDashboard() {
  const [orderCount, setOrderCount] = useState(0);
  useEffect(() => {
    api.get("/orders/my-orders").then((res) => setOrderCount(res.data.data.length)).catch(() => {});
  }, []);

  return (
    <div className="page-layout">
      <Navbar />
      <main className="page-main">
        <div className="page-header"><h1>Customer Dashboard</h1></div>
        <div className="dashboard-grid">
          <Link to="/orders/new" className="dashboard-card blue">
            <h3>New Order</h3>
            <p>Create a new delivery order</p>
          </Link>
          <Link to="/orders" className="dashboard-card green">
            <h3>My Orders</h3>
            <p>{orderCount} orders</p>
          </Link>
        </div>
      </main>
    </div>
  );
}

function AgentDashboard() {
  return (
    <div className="page-layout">
      <Navbar />
      <main className="page-main">
        <div className="page-header"><h1>Agent Dashboard</h1></div>
        <div className="dashboard-grid">
          <Link to="/agent/deliveries" className="dashboard-card blue">
            <h3>My Deliveries</h3>
            <p>View and manage assigned deliveries</p>
          </Link>
        </div>
      </main>
    </div>
  );
}

function AdminDashboardHome() {
  return (
    <div className="page-layout">
      <Navbar />
      <main className="page-main">
        <div className="page-header"><h1>Admin Dashboard</h1></div>
        <div className="dashboard-grid">
          <Link to="/admin/orders" className="dashboard-card blue">
            <h3>Orders</h3>
            <p>Manage all orders</p>
          </Link>
          <Link to="/admin/zones" className="dashboard-card green">
            <h3>Zones</h3>
            <p>Manage delivery zones</p>
          </Link>
          <Link to="/admin/rates" className="dashboard-card orange">
            <h3>Rate Cards</h3>
            <p>Configure pricing</p>
          </Link>
          <Link to="/admin/audit" className="dashboard-card purple">
            <h3>Audit Trail</h3>
            <p>View system activity</p>
          </Link>
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
