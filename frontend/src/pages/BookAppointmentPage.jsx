import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const getTodayISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export default function BookAppointmentPage() {
  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedNo, setBookedNo] = useState('');

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let ignore = false;

    const fetchDoctors = async () => {
      setDoctorsLoading(true);
      try {
        const res = await apiClient.get('/doctors');
        if (!ignore) {
          const list = res.data.doctors || [];
          setDoctors(list);
          const firstAvailable = list.find((d) => d.isAvailable) || list[0];
          if (firstAvailable) {
            setDoctorId(firstAvailable._id);
          }
        }
      } catch {
        if (!ignore) {
          setError('Unable to load doctors list. Please refresh the page.');
        }
      } finally {
        if (!ignore) {
          setDoctorsLoading(false);
        }
      }
    };

    fetchDoctors();
    return () => {
      ignore = true;
    };
  }, []);

  // Derive payable fee during render — never stored in separate state
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedNo('');
    setSubmitting(true);

    try {
      const res = await apiClient.post(
        '/appointments',
        { doctorId, date, timeSlot, visitType },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setBookedNo(res.data.appointmentNo || res.data.appointment?.appointmentNo);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(
        err.response?.data?.message ||
          'Could not book appointment. Please try another slot.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Book Appointment</h1>
        <p className="subtitle">
          Choose a specialist, preferred date, and 30-minute clinic slot. Video
          consultations receive a 20% discount.
        </p>
      </div>

      <div className="card form-card">
        {doctorsLoading ? (
          <div className="loading-state">Loading available doctors…</div>
        ) : (
          <form onSubmit={handleSubmit} className="form-grid">
            <div className="form-group">
              <label htmlFor="doctor">Select Doctor</label>
              <select
                id="doctor"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                required
              >
                <option value="" disabled>
                  -- Select a doctor --
                </option>
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id}>
                    {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                    {!doc.isAvailable ? ' [Unavailable]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="date">Appointment Date</label>
                <input
                  id="date"
                  type="date"
                  value={date}
                  min={getTodayISO()}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="timeSlot">Time Slot</label>
                <select
                  id="timeSlot"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  required
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="visitType">Visit Type</label>
              <select
                id="visitType"
                value={visitType}
                onChange={(e) => setVisitType(e.target.value)}
                required
              >
                <option value="in-person">In-Person Visit (100% fee)</option>
                <option value="video">Video Consultation (20% off)</option>
              </select>
            </div>

            <div className="fee-banner">
              <span>Payable fee: ₹{payableFee}</span>
              {visitType === 'video' && selectedDoctor && (
                <small>20% video discount applied</small>
              )}
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            {bookedNo && (
              <div className="alert alert-success">
                Appointment confirmed! Your Appointment No is{' '}
                <strong>{bookedNo}</strong>.
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !doctorId}
            >
              {submitting ? 'Booking Appointment…' : 'Confirm Booking'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
