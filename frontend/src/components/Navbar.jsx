import React, { useState, useEffect } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import NextGenLogo from './NextGenLogo';

const Navbar = ({ theme, toggleTheme }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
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

  useEffect(() => {
    const handleClickOutside = (event) => {
      const dropdownEl = document.getElementById('user-profile-dropdown');
      if (dropdownEl && !dropdownEl.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    if (dropdownOpen) {
      document.addEventListener('click', handleClickOutside);
    }
    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [dropdownOpen]);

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
          <Link className="navbar-brand m-0" to="/" style={{ display: 'inline-flex', alignItems: 'center' }}>
            <NextGenLogo size="22px" />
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
                <div className="dropdown position-relative" id="user-profile-dropdown">
                  <button 
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    className="btn border-0 d-flex align-items-center gap-2 p-1 rounded-pill hover-bg-light"
                    style={{ background: 'transparent' }}
                  >
                    <div className="bg-primary rounded-circle d-flex align-items-center justify-content-center fw-bold" style={{ width: '36px', height: '36px', color: 'var(--primary-contrast)' }}>
                      {user.name ? user.name.charAt(0) : 'U'}
                    </div>
                    <span className="fw-semibold text-dark small d-none d-md-block me-1">{user.name}</span>
                    <i className="bi bi-chevron-down text-dark small"></i>
                  </button>
                  
                  {dropdownOpen && (
                    <ul className="dropdown-menu show position-absolute end-0 mt-2 shadow-lg border-0 rounded-3 py-2" style={{ minWidth: '180px', zIndex: 1050, background: 'var(--bg-card)' }}>
                      <li className="px-3 py-2 border-bottom">
                        <div className="fw-bold text-dark small">{user.name}</div>
                        <div className="text-muted small text-truncate" style={{ fontSize: '11px' }}>{user.email}</div>
                      </li>
                      {user.role === 'student' && (
                        <li>
                          <Link to="/attendance" className="dropdown-item d-flex align-items-center gap-2 py-2 text-dark small">
                            <i className="bi bi-calendar-check text-primary"></i> My Attendance
                          </Link>
                        </li>
                      )}
                      <li>
                        <Link to="/" className="dropdown-item d-flex align-items-center gap-2 py-2 text-dark small">
                          <i className="bi bi-house-door text-primary"></i> Student Home
                        </Link>
                      </li>
                      <li className="border-top mt-2 pt-2">
                        <button onClick={handleSignOut} className="dropdown-item d-flex align-items-center gap-2 py-2 text-danger small">
                          <i className="bi bi-box-arrow-right"></i> Sign Out
                        </button>
                      </li>
                    </ul>
                  )}
                </div>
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
      {!location.pathname.startsWith('/placement') && (
        <div className="fixed-bottom d-flex justify-content-center mb-4 dock-animation" style={{ zIndex: 1030 }}>
          <div 
            className="bg-white rounded-pill shadow-lg py-3 d-flex align-items-center justify-content-evenly" 
            style={{ 
              width: '90%',
              maxWidth: '900px',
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

            
            <NavLink className="nav-dock-link d-flex flex-column align-items-center text-decoration-none" to="/playground">
              <i className="bi bi-code-slash fs-4 mb-2"></i>
              <span style={{ fontSize: '14px', letterSpacing: '0.5px' }} className="fw-bold">Playground</span>
            </NavLink>

            <NavLink className="nav-dock-link d-flex flex-column align-items-center text-decoration-none" to="/placement">
              <i className="bi bi-briefcase-fill fs-4 mb-2"></i>
              <span style={{ fontSize: '14px', letterSpacing: '0.5px' }} className="fw-bold">Placements</span>
            </NavLink>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;

