import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

const NEXT_LABEL = {
  booked: 'Mark Checked-In',
  'checked-in': 'Start Consultation',
  'in-consultation': 'Complete Visit',
};

export default function DoctorPanel() {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let ignore = false;

    const loadDoctorWorkspace = async () => {
      setLoading(true);
      try {
        const [apptRes, docRes] = await Promise.all([
          apiClient.get('/appointments', {
            headers: { Authorization: `Bearer ${token}` },
          }),
          apiClient.get('/doctors'),
        ]);
        if (!ignore) {
          setAppointments(apptRes.data.appointments || []);
          setDoctors(docRes.data.doctors || []);
        }
      } catch (err) {
        if (err.response?.status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (!ignore) {
          setError('Unable to load doctor panel data.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadDoctorWorkspace();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  const handleAdvanceStatus = async (appointmentId) => {
    setError('');
    setMessage('');
    try {
      const res = await apiClient.patch(
        `/appointments/${appointmentId}/status`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updated = res.data.appointment;
      setAppointments((prev) =>
        prev.map((a) => (a._id === updated._id ? updated : a))
      );
      setMessage(
        `Appointment ${updated.appointmentNo} moved to "${updated.status}".`
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status.');
    }
  };

  const handleToggleAvailability = async (doctorId) => {
    setError('');
    setMessage('');
    try {
      const res = await apiClient.patch(
        `/doctors/${doctorId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updated = res.data.doctor;
      setDoctors((prev) =>
        prev.map((d) => (d._id === updated._id ? updated : d))
      );
      setMessage(
        `${updated.name} is now ${
          updated.isAvailable ? 'Available' : 'Unavailable'
        } (cache invalidated).`
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to toggle availability.');
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Doctor Panel — Visit Status & Availability</h1>
        <p className="subtitle">
          Advance patient visits forward (booked → checked-in → in-consultation →
          completed) and manage doctor availability.
        </p>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ marginBottom: '0.75rem' }}>Doctor Availability Controls</h2>
        {loading ? (
          <div className="loading-state">Loading doctors…</div>
        ) : (
          <div className="doctor-availability-list">
            {doctors.map((doc) => (
              <div key={doc._id} className="doctor-row">
                <div>
                  <strong>{doc.name}</strong> ({doc.specialization}) — ₹
                  {doc.consultationFee}
                </div>
                <button
                  type="button"
                  className={doc.isAvailable ? 'btn btn-outline' : 'btn btn-primary'}
                  onClick={() => handleToggleAvailability(doc._id)}
                >
                  {doc.isAvailable ? 'Set Unavailable' : 'Set Available'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h2 style={{ marginBottom: '0.75rem' }}>Patient Queue Status Updates</h2>
        {loading ? (
          <div className="loading-state">Loading queue…</div>
        ) : appointments.length === 0 ? (
          <div className="empty-state">
            No appointments scheduled yet. Status transition controls appear here
            once patients book slots.
          </div>
        ) : (
          <div className="doctor-queue-list">
            {appointments.map((appt) => (
              <div key={appt._id} className="doctor-row">
                <div>
                  <strong>#{appt.appointmentNo}</strong> —{' '}
                  {appt.patientId?.name || 'Patient'} with{' '}
                  {appt.doctorId?.name || 'Doctor'} ({appt.timeSlot},{' '}
                  {appt.visitType}) · Status: <strong>{appt.status}</strong>
                </div>
                {NEXT_LABEL[appt.status] ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleAdvanceStatus(appt._id)}
                  >
                    {NEXT_LABEL[appt.status]}
                  </button>
                ) : (
                  <span className="meta-label">No further transitions</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
