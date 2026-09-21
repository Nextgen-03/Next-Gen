import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import loginIllustration from '../assets/login_illustration.png';
import NextGenLogo from '../components/NextGenLogo';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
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
    <div className="container py-5 mt-4 min-vh-100 d-flex align-items-center justify-content-center">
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
    </div>
  );
};

export default Login;
