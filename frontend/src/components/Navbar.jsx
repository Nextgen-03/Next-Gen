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
      <nav className="navbar sticky-top py-3 py-md-3.5 border-bottom">
        <div className="container d-flex justify-content-between align-items-center">
          <Link className="navbar-brand m-0" to="/" style={{ display: 'inline-flex', alignItems: 'center' }}>
            <NextGenLogo size="26px" />
          </Link>
          
          <div className="d-flex align-items-center gap-2 gap-sm-3">
            <a href="#contact" className="top-nav-link d-none d-sm-inline-block">
              Contact Us
            </a>
            
            <button 
              onClick={toggleTheme} 
              className="theme-toggle-btn"
              title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              aria-label="Toggle theme"
            >
              {theme === 'light' ? (
                <i className="bi bi-moon-stars-fill fs-6 text-light"></i>
              ) : (
                <i className="bi bi-sun-fill fs-6 text-warning"></i>
              )}
            </button>

            {user ? (
              <div className="d-flex align-items-center">
                <div className="dropdown position-relative" id="user-profile-dropdown">
                  <button 
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    className="user-profile-btn btn border-0 d-flex align-items-center gap-1.5"
                    type="button"
                  >
                    <div 
                      className="rounded-circle d-flex align-items-center justify-content-center fw-bold shadow-sm" 
                      style={{ 
                        width: '34px', 
                        height: '34px', 
                        background: 'linear-gradient(135deg, #facc15 0%, #eab308 100%)',
                        color: '#0f172a',
                        fontSize: '14px'
                      }}
                    >
                      {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <span className="fw-semibold text-white small d-none d-md-inline-block ps-1 pe-0.5">{user.name}</span>
                    <i className="bi bi-chevron-down text-white-50 small pe-1" style={{ fontSize: '11px' }}></i>
                  </button>
                  
                  {dropdownOpen && (
                    <ul className="dropdown-menu dropdown-menu-modern show position-absolute end-0 mt-2" style={{ minWidth: '210px', zIndex: 1050 }}>
                      <li className="px-3 py-2 border-bottom mb-1">
                        <div className="fw-bold text-dark small d-flex align-items-center justify-content-between">
                          <span>{user.name}</span>
                          <span className="badge bg-warning text-dark text-uppercase px-1.5 py-0.5" style={{ fontSize: '10px' }}>
                            {user.role || 'Student'}
                          </span>
                        </div>
                        <div className="text-muted small text-truncate mt-0.5" style={{ fontSize: '12px' }}>{user.email}</div>
                      </li>
                      {user.role === 'student' && (
                        <li>
                          <Link to="/attendance" className="dropdown-item d-flex align-items-center gap-2.5 py-2 text-dark small" onClick={() => setDropdownOpen(false)}>
                            <i className="bi bi-calendar-check text-primary"></i>
                            <span>My Attendance</span>
                          </Link>
                        </li>
                      )}
                      <li>
                        <Link to="/" className="dropdown-item d-flex align-items-center gap-2.5 py-2 text-dark small" onClick={() => setDropdownOpen(false)}>
                          <i className="bi bi-house-door text-primary"></i>
                          <span>Student Home</span>
                        </Link>
                      </li>
                      <li className="border-top mt-1 pt-1">
                        <button onClick={handleSignOut} className="dropdown-item d-flex align-items-center gap-2.5 py-2 text-danger small">
                          <i className="bi bi-box-arrow-right"></i>
                          <span>Sign Out</span>
                        </button>
                      </li>
                    </ul>
                  )}
                </div>
              </div>
            ) : (
              <Link to="/login" className="btn btn-primary btn-modern rounded-pill px-3.5 py-1.5 fw-bold text-decoration-none d-inline-flex align-items-center gap-1.5 shadow-sm">
                <span>Sign In</span>
                <i className="bi bi-arrow-right-short fs-5"></i>
              </Link>
            )}
          </div>
        </div>
      </nav>

      {/* Fixed Bottom-Center Navigation Dock */}
      {!location.pathname.startsWith('/placement') && (
        <div className="fixed-bottom d-flex justify-content-center mb-3 mb-sm-4 dock-animation" style={{ zIndex: 1030 }}>
          <div className="dock-container">
            <NavLink className="nav-dock-pill" to="/" end>
              <i className="bi bi-house-door-fill"></i>
              <span>Home</span>
            </NavLink>
            
            <NavLink className="nav-dock-pill" to="/courses">
              <i className="bi bi-book-fill"></i>
              <span>MyJourney</span>
            </NavLink>
            
            <NavLink className="nav-dock-pill" to="/playground">
              <i className="bi bi-code-slash"></i>
              <span>Playground</span>
            </NavLink>

            <NavLink className="nav-dock-pill" to="/placement">
              <i className="bi bi-briefcase-fill"></i>
              <span>Placements</span>
            </NavLink>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;

