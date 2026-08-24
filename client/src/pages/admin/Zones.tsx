import { useState, useEffect } from "react";
import api from "../../utils/api";
import AdminLayout from "../../components/AdminLayout";

interface Zone {
  id: string;
  name: string;
  isActive: boolean;
  areas: { id: string; name: string }[];
  _count: { areas: number };
}

function Zones() {
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newZoneName, setNewZoneName] = useState("");
  const [selectedZone, setSelectedZone] = useState<Zone | null>(null);
  const [newAreaName, setNewAreaName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchZones();
  }, []);

  const fetchZones = async () => {
    try {
      const res = await api.get("/admin/zones");
      setZones(res.data.data);
    } catch (err) {
      setError("Failed to load zones");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateZone = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/admin/zones", { name: newZoneName });
      setNewZoneName("");
      setShowCreate(false);
      fetchZones();
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to create zone");
    }
  };

  const handleDeleteZone = async (id: string) => {
    if (!confirm("Are you sure you want to delete this zone?")) return;
    try {
      await api.delete(`/admin/zones/${id}`);
      fetchZones();
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to delete zone");
    }
  };

  const handleAddArea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedZone) return;
    setError("");
    try {
      await api.post("/admin/zones/areas", {
        name: newAreaName,
        zoneId: selectedZone.id,
      });
      setNewAreaName("");
      fetchZones();
      const updated = zones.find((z) => z.id === selectedZone.id);
      if (updated) setSelectedZone(updated);
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to add area");
    }
  };

  const handleRemoveArea = async (areaId: string) => {
    if (!confirm("Remove this area from the zone?")) return;
    try {
      await api.delete(`/admin/zones/areas/${areaId}`);
      fetchZones();
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to remove area");
    }
  };

  if (loading) return <AdminLayout><p>Loading...</p></AdminLayout>;

  return (
    <AdminLayout>
      <div className="page-header">
        <h1>Zone Management</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          + New Zone
        </button>
      </div>

      {error && <p className="error-message">{error}</p>}

      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Create Zone</h2>
            <form onSubmit={handleCreateZone}>
              <div className="form-group">
                <label>Zone Name</label>
                <input
                  value={newZoneName}
                  onChange={(e) => setNewZoneName(e.target.value)}
                  required
                  placeholder="e.g. Zone E - Pune"
                />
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

      <div className="zones-grid">
        {zones.map((zone) => (
          <div key={zone.id} className="zone-card">
            <div className="zone-header">
              <h3>{zone.name}</h3>
              <span className={`badge ${zone.isActive ? "badge-active" : "badge-inactive"}`}>
                {zone.isActive ? "Active" : "Inactive"}
              </span>
            </div>
            <p className="zone-count">{zone._count.areas} areas</p>

            <div className="zone-areas">
              {zone.areas.map((area) => (
                <div key={area.id} className="area-tag">
                  {area.name}
                  <button onClick={() => handleRemoveArea(area.id)} className="area-remove">
                    ×
                  </button>
                </div>
              ))}
            </div>

            <div className="zone-actions">
              <button
                className="btn btn-sm btn-secondary"
                onClick={() => setSelectedZone(selectedZone?.id === zone.id ? null : zone)}
              >
                {selectedZone?.id === zone.id ? "Close" : "+ Add Area"}
              </button>
              <button
                className="btn btn-sm btn-danger"
                onClick={() => handleDeleteZone(zone.id)}
              >
                Delete
              </button>
            </div>

            {selectedZone?.id === zone.id && (
              <form onSubmit={handleAddArea} className="add-area-form">
                <input
                  value={newAreaName}
                  onChange={(e) => setNewAreaName(e.target.value)}
                  required
                  placeholder="Area name"
                />
                <button type="submit" className="btn btn-primary btn-sm">Add</button>
              </form>
            )}
          </div>
        ))}
      </div>
    </AdminLayout>
  );
}

export default Zones;
