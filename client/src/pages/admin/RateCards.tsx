import { useState, useEffect } from "react";
import api from "../../utils/api";
import AdminLayout from "../../components/AdminLayout";

interface RateCard {
  id: string;
  name: string;
  orderType: "B2B" | "B2C";
  routeType: "INTRA_ZONE" | "INTER_ZONE";
  ratePerKg: number;
  minCharge: number;
  codSurcharge: number;
  isActive: boolean;
  zoneId: string | null;
  zone: { id: string; name: string } | null;
}

function RateCards() {
  const [cards, setCards] = useState<RateCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [filterOrderType, setFilterOrderType] = useState<string>("");
  const [filterRouteType, setFilterRouteType] = useState<string>("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    orderType: "B2B",
    routeType: "INTRA_ZONE",
    ratePerKg: "",
    minCharge: "",
    codSurcharge: "",
  });

  useEffect(() => {
    fetchCards();
  }, []);

  const fetchCards = async () => {
    try {
      const res = await api.get("/admin/rates");
      setCards(res.data.data);
    } catch (err) {
      setError("Failed to load rate cards");
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/admin/rates", {
        name: form.name,
        orderType: form.orderType,
        routeType: form.routeType,
        ratePerKg: Number(form.ratePerKg),
        minCharge: form.minCharge ? Number(form.minCharge) : 0,
        codSurcharge: form.codSurcharge ? Number(form.codSurcharge) : 0,
      });
      setForm({ name: "", orderType: "B2B", routeType: "INTRA_ZONE", ratePerKg: "", minCharge: "", codSurcharge: "" });
      setShowCreate(false);
      fetchCards();
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to create rate card");
    }
  };

  const handleToggle = async (id: string) => {
    try {
      await api.patch(`/admin/rates/${id}/toggle`);
      fetchCards();
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to toggle");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this rate card?")) return;
    try {
      await api.delete(`/admin/rates/${id}`);
      fetchCards();
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to delete");
    }
  };

  const filtered = cards.filter((c) => {
    if (filterOrderType && c.orderType !== filterOrderType) return false;
    if (filterRouteType && c.routeType !== filterRouteType) return false;
    return true;
  });

  if (loading) return <AdminLayout><p>Loading...</p></AdminLayout>;

  return (
    <AdminLayout>
      <div className="page-header">
        <h1>Rate Card Management</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          + New Rate Card
        </button>
      </div>

      {error && <p className="error-message">{error}</p>}

      <div className="filters">
        <select value={filterOrderType} onChange={(e) => setFilterOrderType(e.target.value)}>
          <option value="">All Types</option>
          <option value="B2B">B2B</option>
          <option value="B2C">B2C</option>
        </select>
        <select value={filterRouteType} onChange={(e) => setFilterRouteType(e.target.value)}>
          <option value="">All Routes</option>
          <option value="INTRA_ZONE">Intra-Zone</option>
          <option value="INTER_ZONE">Inter-Zone</option>
        </select>
      </div>

      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Create Rate Card</h2>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label>Name</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  placeholder="e.g. B2B Intra-Zone Premium"
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Order Type</label>
                  <select value={form.orderType} onChange={(e) => setForm({ ...form, orderType: e.target.value })}>
                    <option value="B2B">B2B</option>
                    <option value="B2C">B2C</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Route Type</label>
                  <select value={form.routeType} onChange={(e) => setForm({ ...form, routeType: e.target.value })}>
                    <option value="INTRA_ZONE">Intra-Zone</option>
                    <option value="INTER_ZONE">Inter-Zone</option>
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Rate per Kg (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.ratePerKg}
                    onChange={(e) => setForm({ ...form, ratePerKg: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Min Charge (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.minCharge}
                    onChange={(e) => setForm({ ...form, minCharge: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>COD Surcharge (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.codSurcharge}
                    onChange={(e) => setForm({ ...form, codSurcharge: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th>Route</th>
              <th>Rate/kg</th>
              <th>Min</th>
              <th>COD</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((card) => (
              <tr key={card.id}>
                <td>{card.name}</td>
                <td><span className={`badge badge-${card.orderType.toLowerCase()}`}>{card.orderType}</span></td>
                <td>{card.routeType === "INTRA_ZONE" ? "Intra" : "Inter"}</td>
                <td>₹{card.ratePerKg}</td>
                <td>₹{card.minCharge}</td>
                <td>₹{card.codSurcharge}</td>
                <td>
                  <span className={`badge ${card.isActive ? "badge-active" : "badge-inactive"}`}>
                    {card.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td>
                  <button className="btn btn-sm btn-secondary" onClick={() => handleToggle(card.id)}>
                    {card.isActive ? "Deactivate" : "Activate"}
                  </button>
                  <button className="btn btn-sm btn-danger" onClick={() => handleDelete(card.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}

export default RateCards;
