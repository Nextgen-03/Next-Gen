import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import loginIllustration from '../assets/login_illustration.png';
import NextGenLogo from '../components/NextGenLogo';

const Login = ({ theme: propTheme, toggleTheme: propToggleTheme }) => {
  const [localTheme, setLocalTheme] = useState(() => {
    return document.documentElement.getAttribute('data-theme') || localStorage.getItem('theme') || 'light';
  });

  const activeTheme = propTheme || localTheme;

  const handleToggleTheme = () => {
    if (propToggleTheme) {
      propToggleTheme();
    } else {
      const next = activeTheme === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('theme', next);
      setLocalTheme(next);
    }
  };

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showFeeModal, setShowFeeModal] = useState(false);
  const [feeModalMessage, setFeeModalMessage] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setIsLoading(true);

    try {
      const apiUrl = (import.meta.env.VITE_API_URL || 'https://next-gen-3v3l.onrender.com').replace(/\/+$/, '');
      const response = await axios.post(`${apiUrl}/api/auth/login`, {
        email,
        password,
      });

      const data = response.data;

      // Store auth details
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      
      setSuccessMsg('Login successful! Redirecting...');
      
      // Dispatch custom event so Navbar can pick up auth changes instantly
      window.dispatchEvent(new Event('authChange'));

      setTimeout(() => {
        navigate('/');
      }, 1500);
    } catch (error) {
      if (error.response) {
        if (error.response.data?.accountPaused) {
          setShowFeeModal(true);
          setFeeModalMessage(
            error.response.data.message || 
            "Dear Student, your portal access is currently paused due to pending course fee dues. Kindly complete your fee payment to resume your classes."
          );
          setIsLoading(false);
          return;
        }
        setErrorMsg(error.response.data.message || 'Invalid email or password');
        setIsLoading(false);
        return;
      }

      console.warn('Backend connection failed, trying mock fallback...', error);
      
      // Fallback for Demo/Review purposes when local server is not running
      if (email === 'uday@nextgen.com' && password === 'Uday@123') {
        const mockUser = {
          id: 1452,
          name: 'Uday Kumar',
          email: 'uday@nextgen.com',
          role: 'student',
          rank: 1452,
          course_id: 1
        };
        const mockToken = 'mock_jwt_token_for_demo';
        
        localStorage.setItem('token', mockToken);
        localStorage.setItem('user', JSON.stringify(mockUser));
        
        setSuccessMsg('Demo Login Successful! Redirecting...');
        
        window.dispatchEvent(new Event('authChange'));
        
        setTimeout(() => {
          navigate('/');
        }, 1500);
      } else if (email === 'admin@nextgen.com' && password === 'Admin@123') {
        const mockUser = {
          id: 1,
          name: 'Super Admin',
          email: 'admin@nextgen.com',
          role: 'admin',
          rank: 1
        };
        const mockToken = 'mock_jwt_token_for_admin';
        
        localStorage.setItem('token', mockToken);
        localStorage.setItem('user', JSON.stringify(mockUser));
        
        setSuccessMsg('Admin Demo Login Successful! Redirecting...');
        
        window.dispatchEvent(new Event('authChange'));
        
        setTimeout(() => {
          navigate('/');
        }, 1500);
      } else {
        setErrorMsg('Network error. For Demo login, use: uday@nextgen.com / Uday@123');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoFill = (role) => {
    if (role === 'student') {
      setEmail('uday@nextgen.com');
      setPassword('Uday@123');
    } else {
      setEmail('admin@nextgen.com');
      setPassword('Admin@123');
    }
  };

  return (
    <div className="container py-5 mt-4 min-vh-100 d-flex align-items-center justify-content-center position-relative">
      {/* Floating Theme Toggle in Login */}
      <div className="position-fixed top-0 end-0 p-3 p-md-4" style={{ zIndex: 1050 }}>
        <button 
          type="button"
          onClick={handleToggleTheme} 
          className="theme-toggle-btn shadow-sm"
          title={activeTheme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
          aria-label="Toggle theme"
          style={{
            backgroundColor: activeTheme === 'light' ? '#0f172a' : '#18181b',
            borderColor: activeTheme === 'light' ? '#334155' : 'rgba(255,255,255,0.2)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            cursor: 'pointer'
          }}
        >
          {activeTheme === 'light' ? (
            <i className="bi bi-moon-stars-fill fs-6 text-light"></i>
          ) : (
            <i className="bi bi-sun-fill fs-6 text-warning"></i>
          )}
        </button>
      </div>

      <div className="card shadow-lg border-0 rounded-4 overflow-hidden w-100" style={{ maxWidth: '1100px', background: 'var(--bg-card)' }}>
        <div className="row g-0">
          
          {/* Left Side: Illustrative/Marketing Card (Visible on lg+) */}
          <div className="col-lg-6 d-none d-lg-block" style={{ 
            background: 'radial-gradient(ellipse at 38% 50%, #191200 0%, #0C0C0C 55%, #060606 100%)', 
            position: 'relative',
            overflow: 'hidden'
          }}>
            {/* Top gold fade bar */}
            <div style={{
              position: 'absolute',
              top: 0, left: 0, right: 0,
              height: '3px',
              background: 'linear-gradient(90deg, transparent, #F5C400 30%, #FFE566 50%, #F5C400 70%, transparent)'
            }} />
            
            {/* Corner border accents */}
            <div style={{
              position: 'absolute',
              top: '14px', right: '14px',
              width: '18px', height: '18px',
              borderTop: '1.5px solid rgba(245,196,0,0.35)',
              borderRight: '1.5px solid rgba(245,196,0,0.35)',
              borderRadius: '0 4px 0 0'
            }} />
            <div style={{
              position: 'absolute',
              bottom: '14px', left: '14px',
              width: '18px', height: '18px',
              borderBottom: '1.5px solid rgba(245,196,0,0.35)',
              borderLeft: '1.5px solid rgba(245,196,0,0.35)',
              borderRadius: '0 0 0 4px'
            }} />

            <div className="h-100 d-flex flex-column justify-content-between p-5 text-light">
              {/* Header Text */}
              <div className="animate-fade-in">
                <div className="mb-4" style={{ display: 'flex', alignItems: 'center' }}>
                  <NextGenLogo size="32px" />
                </div>
                <h1 className="display-6 fw-bold lh-sm mb-2" style={{ color: '#ffffff' }}>Empowering Tomorrow's Creators</h1>
                <p className="opacity-75 lead fs-6" style={{ color: '#a1a1aa' }}>Learn generative AI, prompt engineering, and modern fullstack development.</p>
              </div>

              {/* Graphic Asset Placeholder (Vibrant Illustration) */}
              <div className="text-center my-4 d-flex justify-content-center align-items-center" style={{ minHeight: '320px' }}>
                <img 
                  src={loginIllustration} 
                  alt="AI Collaboration Stacking Hands" 
                  className="img-fluid rounded-4 shadow-sm transition-transform hover-scale"
                  style={{ 
                    maxHeight: '300px', 
                    objectFit: 'contain',
                    filter: 'drop-shadow(0px 10px 15px rgba(245, 196, 0, 0.15))' 
                  }} 
                />
              </div>

              {/* Footer Information */}
              <div className="d-flex justify-content-between align-items-center border-top border-secondary border-opacity-25 pt-3 text-xs fw-semibold opacity-75">
                <span><i className="bi bi-lock-fill me-1 text-warning"></i> Secure Authentication</span>
                <span><i className="bi bi-star-fill me-1 text-warning"></i> Global Certification</span>
              </div>
            </div>
          </div>

          {/* Right Side: Login Form */}
          <div className="col-lg-6 col-12 d-flex align-items-center justify-content-center p-4 p-md-5">
            <div className="w-100" style={{ maxWidth: '440px' }}>
              
              {/* Mobile View Header / Logo */}
              <div className="d-flex d-lg-none align-items-center mb-4 justify-content-center">
                <NextGenLogo size="24px" />
              </div>

              {/* Form Welcoming Titles */}
              <div className="mb-4 text-center text-lg-start">
                <h2 className="fw-bold text-dark mb-2">Welcome Back, NextGenian!</h2>
                <p className="text-muted">Let's hustle and make your dreams come true!</p>
              </div>

              {/* Alert Notifications */}
              {errorMsg && (
                <div className="alert alert-danger d-flex align-items-center gap-2 py-2.5 px-3 rounded-3" role="alert">
                  <i className="bi bi-exclamation-triangle-fill fs-5"></i>
                  <div className="small fw-medium">{errorMsg}</div>
                </div>
              )}

              {successMsg && (
                <div className="alert alert-success d-flex align-items-center gap-2 py-2.5 px-3 rounded-3" role="alert">
                  <i className="bi bi-check-circle-fill fs-5"></i>
                  <div className="small fw-medium">{successMsg}</div>
                </div>
              )}

              {/* Form Input fields */}
              <form onSubmit={handleLogin} className="d-flex flex-column gap-3.5">
                
                {/* Email input field */}
                <div className="mb-3">
                  <label className="form-label text-secondary small fw-bold mb-1.5" htmlFor="email-input">Email Address</label>
                  <div className="input-group">
                    <span className="input-group-text bg-light border-end-0 border-secondary border-opacity-25" style={{ color: 'var(--text-muted)' }}>
                      <i className="bi bi-envelope"></i>
                    </span>
                    <input 
                      id="email-input"
                      type="email" 
                      className="form-control bg-light border-start-0 border-secondary border-opacity-25 py-2.5" 
                      placeholder="your-email@gmail.com" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required 
                    />
                  </div>
                </div>

                {/* Password input field */}
                <div className="mb-2">
                  <label className="form-label text-secondary small fw-bold mb-1.5" htmlFor="password-input">Password</label>
                  <div className="input-group">
                    <span className="input-group-text bg-light border-end-0 border-secondary border-opacity-25" style={{ color: 'var(--text-muted)' }}>
                      <i className="bi bi-shield-lock"></i>
                    </span>
                    <input 
                      id="password-input"
                      type={showPassword ? 'text' : 'password'} 
                      className="form-control bg-light border-start-0 border-end-0 border-secondary border-opacity-25 py-2.5" 
                      placeholder="Please enter your password" 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required 
                    />
                    <button 
                      type="button" 
                      className="btn bg-light border-start-0 border-secondary border-opacity-25 d-flex align-items-center"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                    </button>
                  </div>
                </div>

                {/* Forgot Password option */}
                <div className="d-flex justify-content-between align-items-center mb-4">
                  <div className="form-check d-flex align-items-center gap-1.5">
                    <input type="checkbox" className="form-check-input mt-0" id="remember-me" />
                    <label className="form-check-label text-secondary small fw-medium" htmlFor="remember-me">Remember me</label>
                  </div>
                  <a href="#forgot" className="small text-primary fw-bold text-decoration-none hover-underline">Forgot your password?</a>
                </div>

                {/* Login Button */}
                <button 
                  type="submit" 
                  disabled={isLoading}
                  className="btn btn-primary w-100 py-2.5 fw-bold d-flex align-items-center justify-content-center gap-2 rounded-3 shadow-sm"
                >
                  {isLoading ? (
                    <div className="spinner-border spinner-border-sm" role="status"></div>
                  ) : (
                    <>
                      <i className="bi bi-box-arrow-in-right fs-5"></i> Log In
                    </>
                  )}
                </button>
              </form>

              {/* Demo Fill Buttons for Easy Evaluation */}
              <div className="mt-4 pt-3 border-top border-secondary border-opacity-10">
                <span className="d-block small text-muted text-center mb-2 fw-medium">Quick Demo Login:</span>
                <div className="d-flex gap-2 justify-content-center">
                  <button 
                    onClick={() => handleDemoFill('student')} 
                    className="btn btn-sm btn-outline-secondary py-1.5 px-3 rounded-pill fw-semibold"
                  >
                    Student Demo
                  </button>
                  <button 
                    onClick={() => handleDemoFill('admin')} 
                    className="btn btn-sm btn-outline-dark py-1.5 px-3 rounded-pill fw-semibold"
                  >
                    Admin Demo
                  </button>
                </div>
              </div>

            </div>
          </div>
          
        </div>
      </div>

      {/* Polite Fee Due Modal */}
      {showFeeModal && (
        <div 
          className="modal fade show d-block" 
          tabIndex="-1" 
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.65)', zIndex: 1060, backdropFilter: 'blur(3px)' }}
        >
          <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: '480px' }}>
            <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden bg-white text-dark">
              {/* Header with soft accent */}
              <div className="modal-header border-0 pb-0 pt-4 px-4 d-flex justify-content-between align-items-center">
                <div className="d-flex align-items-center gap-3">
                  <div 
                    className="rounded-circle d-flex align-items-center justify-content-center shadow-sm" 
                    style={{ width: '44px', height: '44px', backgroundColor: '#fffbeb', color: '#d97706', border: '1px solid #fef3c7' }}
                  >
                    <i className="bi bi-wallet2 fs-5"></i>
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold mb-0 text-dark" style={{ fontSize: '1.15rem' }}>
                      Portal Access Notice
                    </h5>
                    <span className="badge bg-warning bg-opacity-10 text-warning border border-warning border-opacity-25 mt-0.5" style={{ fontSize: '11px', color: '#b45309' }}>
                      Course Fee Pending
                    </span>
                  </div>
                </div>
                <button 
                  type="button" 
                  className="btn-close shadow-none" 
                  onClick={() => setShowFeeModal(false)}
                />
              </div>

              {/* Body with polite text */}
              <div className="modal-body px-4 py-3">
                <div className="p-3 rounded-3 mb-3" style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <p className="mb-2 fw-semibold text-dark" style={{ fontSize: '0.95rem' }}>
                    Dear Student,
                  </p>
                  <p className="text-secondary small mb-2" style={{ lineHeight: '1.6' }}>
                    {feeModalMessage || "We hope you are having a wonderful learning journey. We noticed that your course fee payment is currently pending on our records."}
                  </p>
                  <p className="text-secondary small mb-0" style={{ lineHeight: '1.6' }}>
                    Your learning portal access is temporarily paused. Kindly clear your pending fee dues at your earliest convenience so your classes, video lessons, and dashboard access can be promptly reactivated.
                  </p>
                </div>

                <div className="d-flex align-items-start gap-2.5 p-3 rounded-3 bg-light border text-muted small">
                  <i className="bi bi-info-circle-fill text-primary fs-6 mt-0.5"></i>
                  <div>
                    <span className="fw-semibold text-dark d-block mb-0.5" style={{ fontSize: '12px' }}>Already made the payment?</span>
                    <span style={{ fontSize: '11.5px', lineHeight: '1.5' }}>If you recently made the payment or need any help regarding installment schedules, please reach out to our administration desk or coordinator.</span>
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="modal-footer border-0 pt-1 px-4 pb-4 gap-2">
                <a 
                  href="mailto:support@nextgen.com?subject=Course%20Fee%20Payment%20Clarification"
                  className="btn btn-outline-secondary btn-sm py-2 px-3 rounded-3 fw-semibold flex-fill text-decoration-none d-flex align-items-center justify-content-center gap-1.5"
                >
                  <i className="bi bi-envelope"></i>
                  <span>Contact Support</span>
                </a>
                <button 
                  type="button" 
                  className="btn btn-primary btn-sm py-2 px-4 rounded-3 fw-semibold flex-fill d-flex align-items-center justify-content-center gap-1.5 shadow-sm"
                  onClick={() => setShowFeeModal(false)}
                >
                  <i className="bi bi-check2"></i>
                  <span>I Understand, Thank You</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;
