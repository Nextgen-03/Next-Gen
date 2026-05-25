import React, { useState, useEffect } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';

const Navbar = ({ theme, toggleTheme }) => {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem('user');
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const handleAuthChange = () => {
      try {
        const storedUser = localStorage.getItem('user');
        setUser(storedUser ? JSON.parse(storedUser) : null);
      } catch {
        setUser(null);
      }
    };
    window.addEventListener('authChange', handleAuthChange);
    return () => window.removeEventListener('authChange', handleAuthChange);
  }, []);

  const handleSignOut = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    window.dispatchEvent(new Event('authChange'));
    navigate('/login');
  };

  return (
    <>
      {/* Top Header just for Logo and Sign In */}
      <nav className="navbar bg-white sticky-top py-3 border-bottom shadow-sm">
        <div className="container d-flex justify-content-between align-items-center">
          <Link className="navbar-brand fw-bold d-flex align-items-center gap-2 m-0" to="/">
            <div className="bg-primary rounded-circle d-flex align-items-center justify-content-center" style={{width: '40px', height: '40px', color: 'var(--primary-contrast)'}}>
              <i className="bi bi-robot fs-5"></i>
            </div>
            <span className="text-gradient fs-4 d-none d-sm-block">NextGen AI</span>
          </Link>
          
          <div className="d-flex align-items-center gap-3 gap-sm-4">
            <a href="#contact" className="text-dark fw-bold text-decoration-none d-none d-sm-block hover-primary">
              Contact Us
            </a>
            
            <button 
              onClick={toggleTheme} 
              className="btn border-0 p-2 d-flex align-items-center justify-content-center rounded-circle"
              style={{ 
                width: '40px', 
                height: '40px', 
                backgroundColor: 'rgba(var(--bs-primary-rgb), 0.1)',
                color: 'var(--text-primary)'
              }}
              title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            >
              {theme === 'light' ? (
                <i className="bi bi-moon-stars-fill fs-5 hover-rotate text-dark"></i>
              ) : (
                <i className="bi bi-sun-fill fs-5 hover-rotate text-primary"></i>
              )}
            </button>

            {user ? (
              <div className="d-flex align-items-center gap-3">
                <div className="d-flex align-items-center gap-2">
                  <div className="bg-primary rounded-circle d-flex align-items-center justify-content-center fw-bold" style={{ width: '36px', height: '36px', color: 'var(--primary-contrast)' }}>
                    {user.name ? user.name.charAt(0) : 'U'}
                  </div>
                  <span className="fw-semibold text-dark small d-none d-md-block">{user.name}</span>
                </div>
                <button onClick={handleSignOut} className="btn btn-outline-danger btn-modern rounded-pill px-3 py-1.5 small fw-semibold">
                  Sign Out <i className="bi bi-box-arrow-right ms-1"></i>
                </button>
              </div>
            ) : (
              <Link to="/login" className="btn btn-primary btn-modern rounded-pill px-4 py-2 fw-bold text-decoration-none d-inline-flex align-items-center">
                Sign In <i className="bi bi-box-arrow-in-right ms-2"></i>
              </Link>
            )}
          </div>
        </div>
      </nav>

      {/* Fixed Bottom-Center Navigation Dock */}
      <div className="fixed-bottom d-flex justify-content-center mb-4 dock-animation" style={{ zIndex: 1030 }}>
        <div 
          className="bg-white rounded-pill shadow-lg py-3 d-flex align-items-center justify-content-evenly" 
          style={{ 
            width: '85%',
            maxWidth: '800px',
            border: '1px solid var(--card-border)'
          }}
        >
          <NavLink className="nav-dock-link d-flex flex-column align-items-center text-decoration-none" to="/" end>
            <i className="bi bi-house-door-fill fs-4 mb-2"></i>
            <span style={{ fontSize: '14px', letterSpacing: '0.5px' }} className="fw-bold">Home</span>
          </NavLink>
          
          <NavLink className="nav-dock-link d-flex flex-column align-items-center text-decoration-none" to="/courses">
            <i className="bi bi-book-fill fs-4 mb-2"></i>
            <span style={{ fontSize: '14px', letterSpacing: '0.5px' }} className="fw-bold">MyJourney</span>
          </NavLink>
          
          <NavLink className="nav-dock-link d-flex flex-column align-items-center text-decoration-none" to="/assessments">
            <i className="bi bi-clipboard2-check-fill fs-4 mb-2"></i>
            <span style={{ fontSize: '14px', letterSpacing: '0.5px' }} className="fw-bold">Assesments</span>
          </NavLink>
        </div>
      </div>
    </>
  );
};

export default Navbar;

