const STATUS_COLOR_MAP = {
  booked: { bg: '#dbeafe', color: '#1d4ed8', border: '#93c5fd' },
  'checked-in': { bg: '#ccfbf1', color: '#0f766e', border: '#5eead4' },
  'in-consultation': { bg: '#ffedd5', color: '#c2410c', border: '#fdba74' },
  completed: { bg: '#dcfce7', color: '#15803d', border: '#86efac' },
  cancelled: { bg: '#f1f5f9', color: '#475569', border: '#cbd5e1' },
};

const formatDateDDMMYYYY = (rawDate) => {
  if (!rawDate) return '';
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return String(rawDate);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
};

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const badgeStyle = STATUS_COLOR_MAP[status] || STATUS_COLOR_MAP.cancelled;

  return (
    <article className="appointment-card">
      <div className="appointment-card-header">
        <div>
          <span className="appointment-no">#{appointmentNo}</span>
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
        </div>
        <span
          className="status-pill"
          style={{
            backgroundColor: badgeStyle.bg,
            color: badgeStyle.color,
            borderColor: badgeStyle.border,
          }}
        >
          {status}
        </span>
      </div>

      <h3 className="doctor-name">{doctorName}</h3>

      <div className="appointment-meta">
        <div>
          <span className="meta-label">Date</span>
          <span className="meta-value">{formatDateDDMMYYYY(date)}</span>
        </div>
        <div>
          <span className="meta-label">Time Slot</span>
          <span className="meta-value">{timeSlot}</span>
        </div>
        <div>
          <span className="meta-label">Visit Type</span>
          <span className="meta-value">{visitType}</span>
        </div>
        <div>
          <span className="meta-label">Fee</span>
          <span className="meta-value">₹{fee}</span>
        </div>
      </div>

      {status === 'booked' && (
        <div className="appointment-card-actions">
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}
