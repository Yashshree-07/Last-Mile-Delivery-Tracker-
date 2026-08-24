import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import NewOrder from "./pages/customer/NewOrder";
import MyOrders from "./pages/customer/MyOrders";
import Tracking from "./pages/customer/Tracking";
import Reschedule from "./pages/customer/Reschedule";
import AgentDeliveries from "./pages/agent/AgentDeliveries";
import AdminOrders from "./pages/admin/AdminOrders";
import Zones from "./pages/admin/Zones";
import RateCards from "./pages/admin/RateCards";
import AuditTrail from "./pages/admin/AuditTrail";

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/dashboard" element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        } />

        {/* Customer */}
        <Route path="/orders/new" element={
          <ProtectedRoute roles={["CUSTOMER"]}>
            <NewOrder />
          </ProtectedRoute>
        } />
        <Route path="/orders" element={
          <ProtectedRoute roles={["CUSTOMER"]}>
            <MyOrders />
          </ProtectedRoute>
        } />
        <Route path="/orders/:id/tracking" element={
          <ProtectedRoute>
            <Tracking />
          </ProtectedRoute>
        } />
        <Route path="/orders/:id/reschedule" element={
          <ProtectedRoute roles={["CUSTOMER"]}>
            <Reschedule />
          </ProtectedRoute>
        } />

        {/* Agent */}
        <Route path="/agent/deliveries" element={
          <ProtectedRoute roles={["AGENT"]}>
            <AgentDeliveries />
          </ProtectedRoute>
        } />

        {/* Admin */}
        <Route path="/admin/orders" element={
          <ProtectedRoute roles={["ADMIN"]}>
            <AdminOrders />
          </ProtectedRoute>
        } />
        <Route path="/admin/zones" element={
          <ProtectedRoute roles={["ADMIN"]}>
            <Zones />
          </ProtectedRoute>
        } />
        <Route path="/admin/rates" element={
          <ProtectedRoute roles={["ADMIN"]}>
            <RateCards />
          </ProtectedRoute>
        } />
        <Route path="/admin/audit" element={
          <ProtectedRoute roles={["ADMIN"]}>
            <AuditTrail />
          </ProtectedRoute>
        } />

        <Route path="/" element={<Navigate to="/login" replace />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;
