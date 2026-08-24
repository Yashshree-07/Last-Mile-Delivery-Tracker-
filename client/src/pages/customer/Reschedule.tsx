import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import api from "../../utils/api";
import Navbar from "../../components/Navbar";

function Reschedule() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [date, setDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api.patch(`/orders/${id}/reschedule`, { scheduledDate: date });
      navigate(`/orders/${id}/tracking`);
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to reschedule");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-layout">
      <Navbar />
      <main className="page-main">
        <div className="page-header">
          <h1>Reschedule Delivery</h1>
          <Link to={`/orders/${id}/tracking`} className="btn btn-secondary">← Back</Link>
        </div>

        <div className="card" style={{ maxWidth: 500 }}>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>New Delivery Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
                required
              />
            </div>
            {error && <p className="error-message">{error}</p>}
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Rescheduling..." : "Confirm Reschedule"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

export default Reschedule;
