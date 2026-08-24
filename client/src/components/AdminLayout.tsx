import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useEffect } from "react";

function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, logout, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!loading && (!user || user.role !== "ADMIN")) {
      navigate("/login");
    }
  }, [user, loading, navigate]);

  if (loading || !user) return null;

  const navItems = [
    { path: "/dashboard", label: "Dashboard" },
    { path: "/admin/zones", label: "Zones" },
    { path: "/admin/rates", label: "Rate Cards" },
  ];

  return (
    <div className="admin-layout">
      <nav className="admin-nav">
        <div className="nav-brand">
          <Link to="/dashboard">LastMile</Link>
        </div>
        <div className="nav-links">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={location.pathname === item.path ? "active" : ""}
            >
              {item.label}
            </Link>
          ))}
        </div>
        <div className="nav-user">
          <span>{user.name}</span>
          <button
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="btn-logout"
          >
            Sign Out
          </button>
        </div>
      </nav>
      <main className="admin-main">{children}</main>
    </div>
  );
}

export default AdminLayout;
