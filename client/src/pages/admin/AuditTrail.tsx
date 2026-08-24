import { useState, useEffect } from "react";
import api from "../../utils/api";
import Navbar from "../../components/Navbar";

interface AuditEvent {
  id: string;
  orderId: string;
  previousStatus: string | null;
  newStatus: string;
  actorRole: string;
  notes: string | null;
  metadata: any;
  createdAt: string;
  actor: { id: string; name: string; email: string; role: string } | null;
  order: { orderNumber: string; status: string };
}

function AuditTrail() {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [limit, setLimit] = useState(50);

  useEffect(() => {
    api.get(`/admin/audit/log?limit=${limit}`).then((res) => {
      setEvents(res.data.data);
    }).finally(() => setLoading(false));
  }, [limit]);

  return (
    <div className="page-layout">
      <Navbar />
      <main className="page-main">
        <div className="page-header">
          <h1>Audit Trail</h1>
          <select value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
            <option value={25}>Last 25</option>
            <option value={50}>Last 50</option>
            <option value={100}>Last 100</option>
          </select>
        </div>

        {loading ? <p>Loading...</p> : (
          <div className="audit-list">
            {events.map((event) => (
              <div key={event.id} className="audit-card">
                <div className="audit-header">
                  <span className="audit-order">{event.order.orderNumber}</span>
                  <span className="audit-time">{new Date(event.createdAt).toLocaleString()}</span>
                </div>
                <div className="audit-body">
                  <div className="audit-transition">
                    <span className="audit-status">{event.previousStatus || "—"}</span>
                    <span className="audit-arrow">→</span>
                    <span className="audit-status">{event.newStatus}</span>
                  </div>
                  <div className="audit-actor">
                    <span className={`actor-role role-${event.actorRole.toLowerCase()}`}>
                      {event.actorRole}
                    </span>
                    <span>{event.actor?.name || "System"}</span>
                  </div>
                  {event.notes && <p className="audit-notes">{event.notes}</p>}
                  {event.metadata && event.metadata.candidates && (
                    <div className="audit-metadata">
                      <strong>Assignment Candidates:</strong>
                      <div className="candidates-list">
                        {event.metadata.candidates.map((c: any, i: number) => (
                          <span key={i} className={`candidate ${c.selected ? "selected" : ""}`}>
                            {c.name} ({c.distance}) {c.selected ? "✓" : ""}
                          </span>
                        ))}
                      </div>
                      <p className="assignment-reason">{event.metadata.reason}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default AuditTrail;
