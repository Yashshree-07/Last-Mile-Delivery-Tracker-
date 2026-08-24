import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!user) return null;

  const customerLinks = [
    { path: "/dashboard", label: "Dashboard" },
    { path: "/orders/new", label: "New Order" },
    { path: "/orders", label: "My Orders" },
  ];

  const agentLinks = [
    { path: "/dashboard", label: "Dashboard" },
    { path: "/agent/deliveries", label: "My Deliveries" },
  ];

  const adminLinks = [
    { path: "/dashboard", label: "Dashboard" },
    { path: "/admin/orders", label: "Orders" },
    { path: "/admin/zones", label: "Zones" },
    { path: "/admin/rates", label: "Rate Cards" },
    { path: "/admin/audit", label: "Audit" },
  ];

  const links = user.role === "ADMIN" ? adminLinks : user.role === "AGENT" ? agentLinks : customerLinks;

  return (
    <nav className="navbar">
      <div className="nav-brand">
        <Link to="/dashboard">LastMile</Link>
      </div>
      <div className="nav-links">
        {links.map((link) => (
          <Link
            key={link.path}
            to={link.path}
            className={location.pathname === link.path ? "active" : ""}
          >
            {link.label}
          </Link>
        ))}
      </div>
      <div className="nav-user">
        <span className="nav-user-name">{user.name}</span>
        <span className="nav-user-role">{user.role}</span>
        <button onClick={() => { logout(); navigate("/login"); }} className="btn-logout">
          Sign Out
        </button>
      </div>
    </nav>
  );
}

export default Navbar;
