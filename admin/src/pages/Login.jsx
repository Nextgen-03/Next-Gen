import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config';
import NextGenLogo from '../components/NextGenLogo';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('expired')) {
      setError('Your admin session has expired. Please sign in again.');
    }
  }, [location]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Client-side validation
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(`${API_URL}/api/auth/login`, {
        email,
        password,
      });

      const data = response.data;

      // Verify if the user is an admin
      if (data.user && data.user.role === 'admin') {
        localStorage.setItem('admin_token', data.token);
        localStorage.setItem('admin_user', JSON.stringify(data.user));
        setLoading(false);
        navigate('/');
      } else {
        setError('Access denied. Administrator privileges required.');
        setLoading(false);
      }
    } catch (err) {
      console.error('Login request error:', err);
      if (err.response && err.response.data && err.response.data.message) {
        setError(err.response.data.message);
      } else {
        setError('Unable to connect to the backend server. Please try again.');
      }
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      {/* Scoped CSS styling for the premium login experience */}
      <style>{`
        .login-container {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: radial-gradient(circle at 10% 20%, rgb(4, 12, 30) 0%, rgb(19, 30, 60) 90%);
          position: relative;
          overflow: hidden;
          font-family: 'Inter', system-ui, -apple-system, sans-serif;
          margin: 0;
          padding: 20px;
        }

        .login-glow-1 {
          position: absolute;
          width: 350px;
          height: 350px;
          background: radial-gradient(circle, rgba(13, 110, 253, 0.15) 0%, rgba(0, 0, 0, 0) 70%);
          top: 10%;
          left: 15%;
          border-radius: 50%;
          pointer-events: none;
        }

        .login-glow-2 {
          position: absolute;
          width: 450px;
          height: 450px;
          background: radial-gradient(circle, rgba(111, 66, 193, 0.15) 0%, rgba(0, 0, 0, 0) 70%);
          bottom: 10%;
          right: 15%;
          border-radius: 50%;
          pointer-events: none;
        }

        .login-card {
          width: 100%;
          max-width: 430px;
          background: rgba(255, 255, 255, 0.05);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 16px;
          padding: 2.5rem;
          box-shadow: 0 15px 35px rgba(0, 0, 0, 0.3);
          z-index: 10;
          color: #fff;
          transition: transform 0.3s ease, box-shadow 0.3s ease;
        }

        .login-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 20px 40px rgba(13, 110, 253, 0.15);
        }

        .brand-logo-container {
          text-align: center;
          margin-bottom: 2rem;
        }

        .brand-icon {
          width: 64px;
          height: 64px;
          background: linear-gradient(135deg, #0d6efd, #6f42c1);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.8rem;
          margin: 0 auto 1rem;
          box-shadow: 0 0 20px rgba(13, 110, 253, 0.4);
          animation: float 3s ease-in-out infinite;
        }

        @keyframes float {
          0% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
          100% { transform: translateY(0px); }
        }

        .brand-title {
          font-weight: 700;
          letter-spacing: 0.5px;
          margin: 0;
          background: linear-gradient(to right, #ffffff, #dcdcdc);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .brand-subtitle {
          font-size: 0.85rem;
          color: rgba(255, 255, 255, 0.6);
          margin-top: 4px;
        }

        .glass-input-wrapper {
          position: relative;
          margin-bottom: 1.25rem;
        }

        .glass-input {
          width: 100%;
          background: rgba(255, 255, 255, 0.07);
          border: 1px solid rgba(255, 255, 255, 0.15);
          color: #fff !important;
          border-radius: 8px;
          padding: 12px 16px 12px 42px;
          transition: all 0.3s ease;
          font-size: 0.95rem;
        }

        .glass-input::placeholder {
          color: rgba(255, 255, 255, 0.4);
        }

        .glass-input:focus {
          background: rgba(255, 255, 255, 0.12);
          border-color: #0d6efd;
          box-shadow: 0 0 0 3px rgba(13, 110, 253, 0.25);
          outline: none;
        }

        .input-icon {
          position: absolute;
          left: 15px;
          top: 50%;
          transform: translateY(-50%);
          color: rgba(255, 255, 255, 0.5);
          font-size: 1.1rem;
          pointer-events: none;
        }

        .glass-btn {
          width: 100%;
          background: linear-gradient(135deg, #0d6efd, #6f42c1);
          border: none;
          color: white;
          font-weight: 600;
          padding: 12px;
          border-radius: 8px;
          transition: all 0.3s ease;
          box-shadow: 0 4px 15px rgba(13, 110, 253, 0.3);
          margin-top: 1rem;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }

        .glass-btn:hover:not(:disabled) {
          background: linear-gradient(135deg, #0b5ed7, #59359a);
          transform: scale(1.015);
          box-shadow: 0 6px 20px rgba(13, 110, 253, 0.5);
        }

        .glass-btn:active:not(:disabled) {
          transform: scale(0.985);
        }

        .glass-btn:disabled {
          opacity: 0.8;
          cursor: not-allowed;
        }

        .custom-alert {
          background: rgba(220, 53, 69, 0.15);
          border: 1px solid rgba(220, 53, 69, 0.35);
          color: #f1aeb5;
          border-radius: 8px;
          font-size: 0.88rem;
          padding: 10px 14px;
          margin-bottom: 1.5rem;
          display: flex;
          align-items: center;
          gap: 8px;
        }
      `}</style>

      {/* Background ambient glowing shapes */}
      <div className="login-glow-1"></div>
      <div className="login-glow-2"></div>

      <div className="login-card">
        <div className="brand-logo-container d-flex flex-column align-items-center mb-4">
          <NextGenLogo size="42px" showSubtext={true} />
          <p className="brand-subtitle mt-3">Sign in to manage courses & portal</p>
        </div>

        {error && (
          <div className="custom-alert">
            <i className="bi bi-exclamation-triangle-fill"></i>
            <div>{error}</div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label text-light-50 small fw-bold" style={{ color: 'rgba(255,255,255,0.7)' }}>Email Address</label>
            <div className="glass-input-wrapper">
              <i className="bi bi-envelope input-icon"></i>
              <input
                type="email"
                className="glass-input"
                placeholder="admin@nextgen.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                required
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="form-label text-light-50 small fw-bold" style={{ color: 'rgba(255,255,255,0.7)' }}>Password</label>
            <div className="glass-input-wrapper position-relative">
              <i className="bi bi-lock input-icon"></i>
              <input
                type={showPassword ? "text" : "password"}
                className="glass-input pe-5"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                required
              />
              <button
                type="button"
                className="btn btn-link position-absolute end-0 top-50 translate-middle-y text-white-50 border-0 p-0 me-3 d-flex align-items-center justify-content-center"
                onClick={() => setShowPassword(prev => !prev)}
                title={showPassword ? "Hide password" : "Show password"}
                style={{ zIndex: 10, background: 'transparent' }}
                tabIndex="-1"
              >
                <i className={`bi ${showPassword ? 'bi-eye-slash-fill' : 'bi-eye-fill'} fs-6`}></i>
              </button>
            </div>
          </div>

          <button type="submit" className="glass-btn btn" disabled={loading}>
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                <span>Authenticating...</span>
              </>
            ) : (
              <>
                <span>Sign In</span>
                <i className="bi bi-arrow-right"></i>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
