interface Event {
  newStatus: string;
  previousStatus: string | null;
  actor: { name: string; role: string };
  notes: string | null;
  timestamp: string;
}

interface Props {
  events: Event[];
  currentStatus: string;
}

const STATUS_ORDER = [
  "CREATED",
  "ASSIGNED",
  "PICKED_UP",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

const STATUS_ICONS: Record<string, string> = {
  CREATED: "✓",
  ASSIGNED: "✓",
  PICKED_UP: "✓",
  IN_TRANSIT: "✓",
  OUT_FOR_DELIVERY: "●",
  DELIVERED: "✓",
  FAILED: "✗",
  RESCHEDULED: "↻",
};

const STATUS_COLORS: Record<string, string> = {
  CREATED: "#27ae60",
  ASSIGNED: "#4a90d9",
  PICKED_UP: "#3498db",
  IN_TRANSIT: "#9b59b6",
  OUT_FOR_DELIVERY: "#e67e22",
  DELIVERED: "#27ae60",
  FAILED: "#e74c3c",
  RESCHEDULED: "#f39c12",
};

function TrackingTimeline({ events, currentStatus }: Props) {
  const completedStatuses = events.map((e) => e.newStatus);
  const isFailed = completedStatuses.includes("FAILED");
  const isRescheduled = completedStatuses.includes("RESCHEDULED");

  return (
    <div className="tracking-timeline">
      {STATUS_ORDER.map((status, idx) => {
        const isCompleted = completedStatuses.includes(status);
        const isCurrent = status === currentStatus;
        const event = events.find((e) => e.newStatus === status);

        if (isFailed && !isRescheduled && idx > completedStatuses.indexOf("FAILED")) {
          return null;
        }

        return (
          <div
            key={status}
            className={`timeline-step ${isCompleted ? "completed" : ""} ${isCurrent ? "current" : ""}`}
          >
            <div className="timeline-icon" style={{ borderColor: STATUS_COLORS[status], background: isCompleted ? STATUS_COLORS[status] : "white" }}>
              {STATUS_ICONS[status]}
            </div>
            {idx < STATUS_ORDER.length - 1 && (
              <div className={`timeline-line ${isCompleted ? "filled" : ""}`} />
            )}
            <div className="timeline-content">
              <div className="timeline-label">{status.replace(/_/g, " ")}</div>
              {event && (
                <div className="timeline-details">
                  <span className="timeline-actor">
                    {event.actor.name} ({event.actor.role})
                  </span>
                  {event.notes && <span className="timeline-notes">{event.notes}</span>}
                  <span className="timeline-time">
                    {new Date(event.timestamp).toLocaleString()}
                  </span>
                </div>
              )}
            </div>
          </div>
        );
      })}

      {isFailed && !isRescheduled && (
        <div className="timeline-step completed">
          <div className="timeline-icon" style={{ borderColor: "#e74c3c", background: "#e74c3c" }}>✗</div>
          <div className="timeline-content">
            <div className="timeline-label" style={{ color: "#e74c3c" }}>FAILED</div>
            <div className="timeline-details">
              {events.filter((e) => e.newStatus === "FAILED").map((e, i) => (
                <span key={i} className="timeline-notes">{e.notes}</span>
              ))}
            </div>
          </div>
        </div>
      )}

      {isRescheduled && (
        <>
          <div className="timeline-step completed">
            <div className="timeline-icon" style={{ borderColor: "#f39c12", background: "#f39c12" }}>↻</div>
            <div className="timeline-content">
              <div className="timeline-label" style={{ color: "#f39c12" }}>RESCHEDULED</div>
            </div>
          </div>
          <div className="timeline-step completed">
            <div className="timeline-icon" style={{ borderColor: "#4a90d9", background: "#4a90d9" }}>✓</div>
            <div className="timeline-content">
              <div className="timeline-label">RE-ASSIGNED</div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default TrackingTimeline;
