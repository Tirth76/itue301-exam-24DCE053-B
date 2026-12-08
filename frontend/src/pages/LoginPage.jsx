import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { login, token, role } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = isRegisterMode ? '/auth/register' : '/auth/login';
      const payload = isRegisterMode
        ? { name, email, password, phone }
        : { email, password };

      const response = await apiClient.post(endpoint, payload);
      const { user, token: jwtToken } = response.data;

      login(user, jwtToken);
      if (user.role === 'doctor') {
        navigate('/doctor');
      } else {
        navigate('/my-appointments');
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Authentication failed. Please check your details and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-container">
      <div className="card auth-card">
        <div className="auth-header">
          <h1>{isRegisterMode ? 'Create Patient Account' : 'MediSlot Sign In'}</h1>
          <p className="subtitle">
            {isRegisterMode
              ? 'Register to book and track your clinic appointments'
              : 'Book appointments, check visit status, and manage clinic slots'}
          </p>
        </div>

        {token && (
          <div className="alert alert-info">
            You are already signed in ({role}). Use the navigation bar to continue.
          </div>
        )}

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-grid">
          {isRegisterMode && (
            <>
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="phone">Phone (10 digits)</label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  pattern="\d{10}"
                  required
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="patient@medislot.com"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              minLength={6}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading
              ? 'Please wait…'
              : isRegisterMode
              ? 'Register as Patient'
              : 'Sign In'}
          </button>
        </form>

        <div className="auth-switch">
          <span>
            {isRegisterMode ? 'Already have an account?' : 'New to MediSlot?'}
          </span>
          <button
            type="button"
            className="btn-link"
            onClick={() => {
              setIsRegisterMode((prev) => !prev);
              setError('');
            }}
          >
            {isRegisterMode ? 'Sign in instead' : 'Register here'}
          </button>
        </div>

        <div className="demo-box">
          <strong>Seeded Demo Accounts:</strong>
          <div>Patient: patient@medislot.com / Password123</div>
          <div>Doctor: doctor@medislot.com / Password123</div>
        </div>
      </div>
    </section>
  );
}
