import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import Navbar from "../../components/Navbar";

interface PriceBreakdown {
  actualWeight: number;
  volumetricWeight: number;
  billableWeight: number;
  pickupZone: string;
  dropZone: string;
  routeType: string;
  ratePerKg: number;
  baseCharge: number;
  codSurcharge: number;
  totalCharge: number;
  rateCardName: string;
}

function NewOrder() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [pricing, setPricing] = useState<PriceBreakdown | null>(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    pickupAddress: "",
    pickupArea: "",
    dropAddress: "",
    dropArea: "",
    length: "",
    breadth: "",
    height: "",
    actualWeight: "",
    orderType: "B2B",
    paymentType: "PREPAID",
  });

  const update = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const calculatePrice = async () => {
    if (!form.pickupArea || !form.dropArea || !form.length || !form.breadth || !form.height || !form.actualWeight) return;
    try {
      const res = await api.post("/pricing/calculate", {
        pickupArea: form.pickupArea,
        dropArea: form.dropArea,
        length: Number(form.length),
        breadth: Number(form.breadth),
        height: Number(form.height),
        actualWeight: Number(form.actualWeight),
        orderType: form.orderType,
        paymentType: form.paymentType,
      });
      setPricing(res.data.data);
      setError("");
    } catch (err: any) {
      setPricing(null);
      setError(err.response?.data?.error || "Failed to calculate price");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await api.post("/orders", {
        pickupAddress: form.pickupAddress,
        pickupArea: form.pickupArea,
        dropAddress: form.dropAddress,
        dropArea: form.dropArea,
        length: Number(form.length),
        breadth: Number(form.breadth),
        height: Number(form.height),
        actualWeight: Number(form.actualWeight),
        orderType: form.orderType,
        paymentType: form.paymentType,
      });
      navigate(`/orders/${res.data.data.order.id}/tracking`);
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to create order");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-layout">
      <Navbar />
      <main className="page-main">
        <div className="page-header"><h1>Create Delivery Order</h1></div>

        <form onSubmit={handleSubmit} className="order-form">
          <div className="form-section">
            <h3>Pickup Details</h3>
            <div className="form-group">
              <label>Pickup Address</label>
              <input value={form.pickupAddress} onChange={(e) => update("pickupAddress", e.target.value)} required placeholder="Full pickup address" />
            </div>
            <div className="form-group">
              <label>Pickup Area</label>
              <input value={form.pickupArea} onChange={(e) => update("pickupArea", e.target.value)} onBlur={calculatePrice} required placeholder="e.g. Katpadi" />
            </div>
          </div>

          <div className="form-section">
            <h3>Drop Details</h3>
            <div className="form-group">
              <label>Drop Address</label>
              <input value={form.dropAddress} onChange={(e) => update("dropAddress", e.target.value)} required placeholder="Full drop address" />
            </div>
            <div className="form-group">
              <label>Drop Area</label>
              <input value={form.dropArea} onChange={(e) => update("dropArea", e.target.value)} onBlur={calculatePrice} required placeholder="e.g. Tambaram" />
            </div>
          </div>

          <div className="form-section">
            <h3>Package Details</h3>
            <div className="form-row">
              <div className="form-group">
                <label>Length (cm)</label>
                <input type="number" step="0.1" min="0.1" value={form.length} onChange={(e) => update("length", e.target.value)} onBlur={calculatePrice} required />
              </div>
              <div className="form-group">
                <label>Breadth (cm)</label>
                <input type="number" step="0.1" min="0.1" value={form.breadth} onChange={(e) => update("breadth", e.target.value)} onBlur={calculatePrice} required />
              </div>
              <div className="form-group">
                <label>Height (cm)</label>
                <input type="number" step="0.1" min="0.1" value={form.height} onChange={(e) => update("height", e.target.value)} onBlur={calculatePrice} required />
              </div>
            </div>
            <div className="form-group">
              <label>Actual Weight (kg)</label>
              <input type="number" step="0.1" min="0.1" value={form.actualWeight} onChange={(e) => update("actualWeight", e.target.value)} onBlur={calculatePrice} required />
            </div>
          </div>

          <div className="form-section">
            <h3>Order Type</h3>
            <div className="form-row">
              <div className="form-group">
                <label>Business Type</label>
                <select value={form.orderType} onChange={(e) => { update("orderType", e.target.value); setTimeout(calculatePrice, 100); }}>
                  <option value="B2B">B2B (Business to Business)</option>
                  <option value="B2C">B2C (Business to Customer)</option>
                </select>
              </div>
              <div className="form-group">
                <label>Payment Type</label>
                <select value={form.paymentType} onChange={(e) => { update("paymentType", e.target.value); setTimeout(calculatePrice, 100); }}>
                  <option value="PREPAID">Prepaid</option>
                  <option value="COD">Cash on Delivery</option>
                </select>
              </div>
            </div>
          </div>

          {pricing && (
            <div className="price-breakdown">
              <h3>Price Breakdown</h3>
              <div className="breakdown-grid">
                <div className="breakdown-row">
                  <span>Actual Weight</span><span>{pricing.actualWeight} kg</span>
                </div>
                <div className="breakdown-row">
                  <span>Volumetric Weight</span><span>{pricing.volumetricWeight} kg</span>
                </div>
                <div className="breakdown-row highlight">
                  <span>Billable Weight</span><span>{pricing.billableWeight} kg</span>
                </div>
                <div className="breakdown-divider" />
                <div className="breakdown-row">
                  <span>Pickup Zone</span><span>{pricing.pickupZone}</span>
                </div>
                <div className="breakdown-row">
                  <span>Drop Zone</span><span>{pricing.dropZone}</span>
                </div>
                <div className="breakdown-row">
                  <span>Route Type</span><span>{pricing.routeType === "INTRA_ZONE" ? "Intra-Zone" : "Inter-Zone"}</span>
                </div>
                <div className="breakdown-divider" />
                <div className="breakdown-row">
                  <span>Rate per Kg</span><span>₹{pricing.ratePerKg}</span>
                </div>
                <div className="breakdown-row">
                  <span>Base Charge</span><span>₹{pricing.baseCharge}</span>
                </div>
                <div className="breakdown-row">
                  <span>COD Surcharge</span><span>₹{pricing.codSurcharge}</span>
                </div>
                <div className="breakdown-divider" />
                <div className="breakdown-row total">
                  <span>Total</span><span>₹{pricing.totalCharge}</span>
                </div>
              </div>
            </div>
          )}

          {error && <p className="error-message">{error}</p>}

          <button type="submit" className="btn btn-primary btn-lg" disabled={loading || !pricing}>
            {loading ? "Creating Order..." : `Confirm Order — ₹${pricing?.totalCharge || "..."}`}
          </button>
        </form>
      </main>
    </div>
  );
}

export default NewOrder;
