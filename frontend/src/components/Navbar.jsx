import React, { useState, useEffect } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import NextGenLogo from './NextGenLogo';
import { API_URL } from '../config';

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

  // Profile modal state
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profilePassword, setProfilePassword] = useState('');
  const [showPasswordToggle, setShowPasswordToggle] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState({ text: '', type: '' });

  // Mentor Connect modal state
  const [isMentorModalOpen, setIsMentorModalOpen] = useState(false);
  const [mentorConfig, setMentorConfig] = useState({
    meeting_link: 'https://meet.google.com/new',
    title: 'Live 1-on-1 Mentor Connect',
    timing: 'Daily 6:00 PM – 8:00 PM IST',
    is_active: true
  });
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    axios.get(`${API_URL}/api/mentor-connect`)
      .then(res => {
        if (res.data) setMentorConfig(res.data);
      })
      .catch(err => console.warn('Could not load mentor connect config', err));
  }, []);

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

  const handleOpenProfileModal = () => {
    if (user) {
      setProfileName(user.name || '');
      setProfileEmail(user.email || '');
      setProfilePassword('');
      setShowPasswordToggle(false);
      setProfileMsg({ text: '', type: '' });
      setIsProfileModalOpen(true);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileMsg({ text: '', type: '' });

    if (!profileName.trim()) {
      setProfileMsg({ text: 'Name cannot be empty.', type: 'danger' });
      return;
    }
    if (!profileEmail.trim()) {
      setProfileMsg({ text: 'Email cannot be empty.', type: 'danger' });
      return;
    }
    if (profilePassword && profilePassword.length < 6) {
      setProfileMsg({ text: 'New password must be at least 6 characters.', type: 'danger' });
      return;
    }

    try {
      setIsSavingProfile(true);
      const token = localStorage.getItem('token');
      const response = await axios.put(
        `${API_URL}/api/auth/profile`,
        {
          name: profileName.trim(),
          email: profileEmail.trim(),
          newPassword: profilePassword ? profilePassword.trim() : undefined,
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      const updatedUser = response.data.user;
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      window.dispatchEvent(new Event('authChange'));
      setProfileMsg({ text: 'Profile updated successfully!', type: 'success' });
      setProfilePassword('');
      setTimeout(() => {
        setIsProfileModalOpen(false);
        setProfileMsg({ text: '', type: '' });
      }, 1400);
    } catch (err) {
      console.error('Error updating profile:', err);
      const message = err.response?.data?.message || 'Failed to update profile. Please try again.';
      setProfileMsg({ text: message, type: 'danger' });
    } finally {
      setIsSavingProfile(false);
    }
  };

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
            <button 
              type="button"
              onClick={() => {
                axios.get(`${API_URL}/api/mentor-connect`).then(r => r.data && setMentorConfig(r.data)).catch(() => {});
                setIsMentorModalOpen(true);
              }}
              className="btn btn-sm d-none d-sm-inline-flex align-items-center gap-1.5 rounded-pill px-3 py-1 fw-semibold shadow-2xs"
              style={{ 
                fontSize: '0.82rem', 
                backgroundColor: 'rgba(234, 179, 8, 0.14)', 
                color: '#eab308', 
                border: '1.5px solid #eab308' 
              }}
              title="Connect with your NextGen mentor"
            >
              <i className="bi bi-camera-video-fill"></i>
              <span>Mentor Connect</span>
              <span className="rounded-circle" style={{ width: '6px', height: '6px', backgroundColor: '#22c55e', display: 'inline-block' }}></span>
            </button>
            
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
                    <i className="bi bi-chevron-down text-white small pe-1 opacity-75" style={{ fontSize: '11px' }}></i>
                  </button>
                  
                  {dropdownOpen && (
                    <ul className="dropdown-menu dropdown-menu-modern show position-absolute end-0 mt-2" style={{ minWidth: '220px', zIndex: 1050 }}>
                      <li className="px-3 py-2 border-bottom mb-1">
                        <div className="fw-bold small d-flex align-items-center justify-content-between" style={{ color: 'var(--text-primary)' }}>
                          <span className="text-truncate pe-1">{user.name}</span>
                          <span className="badge bg-warning text-dark text-uppercase px-1.5 py-0.5" style={{ fontSize: '10px', fontWeight: 700 }}>
                            {user.role || 'Student'}
                          </span>
                        </div>
                        <div className="text-muted small text-truncate mt-0.5" style={{ fontSize: '12px' }}>{user.email}</div>
                      </li>
                      <li>
                        <button 
                          className="dropdown-item d-flex align-items-center gap-2.5 py-2 small" 
                          style={{ color: 'var(--text-primary)' }}
                          onClick={() => {
                            setDropdownOpen(false);
                            handleOpenProfileModal();
                          }}
                        >
                          <i className="bi bi-person-gear text-warning"></i>
                          <span>Profile & Settings</span>
                        </button>
                      </li>
                      {user.role === 'student' && (
                        <li>
                          <Link to="/attendance" className="dropdown-item d-flex align-items-center gap-2.5 py-2 small" style={{ color: 'var(--text-primary)' }} onClick={() => setDropdownOpen(false)}>
                            <i className="bi bi-calendar-check text-primary"></i>
                            <span>My Attendance</span>
                          </Link>
                        </li>
                      )}
                      <li>
                        <Link to="/" className="dropdown-item d-flex align-items-center gap-2.5 py-2 small" style={{ color: 'var(--text-primary)' }} onClick={() => setDropdownOpen(false)}>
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

          <NavLink className="nav-dock-pill placement-highlight-pill" to="/placement">
            <span className="dock-pill-badge">Hiring</span>
            <i className="bi bi-briefcase-fill"></i>
            <span>Placements</span>
          </NavLink>
        </div>
      </div>

      {/* Profile Settings & Update Modal */}
      {isProfileModalOpen && (
        <div 
          className="modal fade show d-block" 
          tabIndex="-1" 
          style={{ 
            backgroundColor: 'rgba(0, 0, 0, 0.65)', 
            backdropFilter: 'blur(6px)', 
            zIndex: 1060 
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsProfileModalOpen(false);
          }}
        >
          <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: '480px' }}>
            <div 
              className="modal-content border-0 shadow-lg"
              style={{
                borderRadius: '20px',
                background: theme === 'dark' ? '#18181b' : '#ffffff',
                color: theme === 'dark' ? '#f4f4f5' : '#0f172a',
                border: theme === 'dark' ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.08)'
              }}
            >
              {/* Modal Header */}
              <div 
                className="modal-header border-bottom px-4 py-3 d-flex align-items-center justify-content-between"
                style={{ borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)' }}
              >
                <div className="d-flex align-items-center gap-2">
                  <div 
                    className="rounded-circle d-flex align-items-center justify-content-center shadow-sm"
                    style={{ width: '36px', height: '36px', background: 'rgba(250, 204, 21, 0.18)', color: '#eab308' }}
                  >
                    <i className="bi bi-person-gear fs-5"></i>
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold fs-6 mb-0">Profile & Settings</h5>
                    <span className="text-secondary small" style={{ fontSize: '11px' }}>Manage your account details</span>
                  </div>
                </div>
                <button 
                  type="button" 
                  className={`btn-close ${theme === 'dark' ? 'btn-close-white' : ''}`}
                  onClick={() => setIsProfileModalOpen(false)}
                  aria-label="Close"
                ></button>
              </div>

              {/* Modal Body */}
              <div className="modal-body px-4 py-4">
                {/* User Card Summary */}
                <div 
                  className="p-3 mb-3 rounded-4 d-flex align-items-center gap-3"
                  style={{
                    background: theme === 'dark' ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc',
                    border: theme === 'dark' ? '1px solid rgba(255, 255, 255, 0.06)' : '1px solid #e2e8f0'
                  }}
                >
                  <div 
                    className="rounded-circle d-flex align-items-center justify-content-center fw-bold shadow-sm"
                    style={{
                      width: '48px',
                      height: '48px',
                      background: 'linear-gradient(135deg, #facc15 0%, #eab308 100%)',
                      color: '#0f172a',
                      fontSize: '19px',
                      flexShrink: 0
                    }}
                  >
                    {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div className="overflow-hidden flex-grow-1">
                    <div className="d-flex align-items-center gap-2 mb-0.5">
                      <span className="fw-bold text-truncate">{user?.name}</span>
                      <span 
                        className="badge bg-warning text-dark text-uppercase px-2 py-0.5"
                        style={{ fontSize: '10px', letterSpacing: '0.4px', fontWeight: 700 }}
                      >
                        {user?.role || 'Student'}
                      </span>
                    </div>
                    <div className="text-secondary small text-truncate" style={{ fontSize: '12px' }}>
                      {user?.email}
                    </div>
                    {user?.fee_status && (
                      <div className="mt-1">
                        <span 
                          className={`badge ${user.fee_status.toLowerCase() === 'paid' ? 'bg-success' : 'bg-secondary'} rounded-pill`} 
                          style={{ fontSize: '10px' }}
                        >
                          Fees: {user.fee_status}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Status Message */}
                {profileMsg.text && (
                  <div className={`alert alert-${profileMsg.type} py-2 px-3 small rounded-3 d-flex align-items-center gap-2 mb-3`}>
                    <i className={`bi ${profileMsg.type === 'success' ? 'bi-check-circle-fill text-success' : 'bi-exclamation-triangle-fill text-danger'}`}></i>
                    <span>{profileMsg.text}</span>
                  </div>
                )}

                {/* Edit Form */}
                <form onSubmit={handleUpdateProfile}>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-secondary mb-1">Full Name</label>
                    <div className="input-group">
                      <span 
                        className="input-group-text"
                        style={{
                          background: theme === 'dark' ? '#27272a' : '#f1f5f9',
                          borderColor: theme === 'dark' ? '#3f3f46' : '#cbd5e1',
                          color: theme === 'dark' ? '#a1a1aa' : '#64748b'
                        }}
                      >
                        <i className="bi bi-person"></i>
                      </span>
                      <input 
                        type="text"
                        className="form-control"
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        required
                        placeholder="Enter your name"
                        style={{
                          background: theme === 'dark' ? '#1f1f23' : '#ffffff',
                          borderColor: theme === 'dark' ? '#3f3f46' : '#cbd5e1',
                          color: theme === 'dark' ? '#f4f4f5' : '#0f172a'
                        }}
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-secondary mb-1">Email Address</label>
                    <div className="input-group">
                      <span 
                        className="input-group-text"
                        style={{
                          background: theme === 'dark' ? '#27272a' : '#f1f5f9',
                          borderColor: theme === 'dark' ? '#3f3f46' : '#cbd5e1',
                          color: theme === 'dark' ? '#a1a1aa' : '#64748b'
                        }}
                      >
                        <i className="bi bi-envelope"></i>
                      </span>
                      <input 
                        type="email"
                        className="form-control"
                        value={profileEmail}
                        onChange={(e) => setProfileEmail(e.target.value)}
                        required
                        placeholder="Enter your email"
                        style={{
                          background: theme === 'dark' ? '#1f1f23' : '#ffffff',
                          borderColor: theme === 'dark' ? '#3f3f46' : '#cbd5e1',
                          color: theme === 'dark' ? '#f4f4f5' : '#0f172a'
                        }}
                      />
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <label className="form-label small fw-semibold text-secondary mb-0">
                        New Password <span className="fw-normal text-muted" style={{ fontSize: '11px' }}>(Optional)</span>
                      </label>
                    </div>
                    <div className="input-group">
                      <span 
                        className="input-group-text"
                        style={{
                          background: theme === 'dark' ? '#27272a' : '#f1f5f9',
                          borderColor: theme === 'dark' ? '#3f3f46' : '#cbd5e1',
                          color: theme === 'dark' ? '#a1a1aa' : '#64748b'
                        }}
                      >
                        <i className="bi bi-lock"></i>
                      </span>
                      <input 
                        type={showPasswordToggle ? "text" : "password"}
                        className="form-control"
                        value={profilePassword}
                        onChange={(e) => setProfilePassword(e.target.value)}
                        placeholder="Leave blank to keep current password"
                        minLength={6}
                        style={{
                          background: theme === 'dark' ? '#1f1f23' : '#ffffff',
                          borderColor: theme === 'dark' ? '#3f3f46' : '#cbd5e1',
                          color: theme === 'dark' ? '#f4f4f5' : '#0f172a'
                        }}
                      />
                      <button 
                        type="button"
                        className="btn"
                        onClick={() => setShowPasswordToggle(!showPasswordToggle)}
                        style={{
                          background: theme === 'dark' ? '#27272a' : '#f1f5f9',
                          borderColor: theme === 'dark' ? '#3f3f46' : '#cbd5e1',
                          color: theme === 'dark' ? '#a1a1aa' : '#64748b'
                        }}
                        title={showPasswordToggle ? "Hide password" : "Show password"}
                      >
                        <i className={`bi ${showPasswordToggle ? 'bi-eye-slash-fill' : 'bi-eye-fill'}`}></i>
                      </button>
                    </div>
                    <small className="text-secondary d-block mt-1" style={{ fontSize: '11px' }}>
                      Must be at least 6 characters if you want to update it.
                    </small>
                  </div>

                  <div className="d-flex align-items-center justify-content-end gap-2 pt-2 border-top" style={{ borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)' }}>
                    <button 
                      type="button" 
                      className="btn btn-secondary rounded-pill px-3.5 py-1.5 small fw-semibold"
                      onClick={() => setIsProfileModalOpen(false)}
                      disabled={isSavingProfile}
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="btn btn-primary rounded-pill px-4 py-1.5 small fw-bold d-flex align-items-center gap-1.5 shadow-sm"
                      disabled={isSavingProfile}
                    >
                      {isSavingProfile ? (
                        <>
                          <span className="spinner-border spinner-border-sm" role="status"></span>
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <i className="bi bi-check-lg"></i>
                          <span>Save Changes</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mentor Connect Live Meeting Modal */}
      {isMentorModalOpen && (
        <div 
          className="modal fade show d-block" 
          tabIndex="-1" 
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(8px)', zIndex: 9999 }}
        >
          <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: '480px' }}>
            <div className="modal-content border-0 shadow-2xl rounded-4 overflow-hidden" style={{ background: 'var(--bg-card)', borderColor: 'var(--card-border)' }}>
              
              {/* Premium Top Bar */}
              <div 
                className="w-100" 
                style={{ 
                  height: '6px', 
                  background: 'linear-gradient(90deg, #facc15 0%, #eab308 100%)' 
                }}
              />

              <div className="modal-body p-4 text-center">
                {/* Close Button */}
                <div className="d-flex justify-content-end mb-2">
                  <button 
                    type="button" 
                    className="btn-close" 
                    onClick={() => {
                      setIsMentorModalOpen(false);
                      setIsCopied(false);
                    }}
                    aria-label="Close"
                  ></button>
                </div>

                {/* Live Mentor Icon */}
                <div className="mb-3 d-flex justify-content-center">
                  <div 
                    className="rounded-circle d-flex align-items-center justify-content-center shadow-sm"
                    style={{ 
                      width: '74px', 
                      height: '74px', 
                      backgroundColor: 'rgba(234, 179, 8, 0.15)', 
                      color: '#eab308',
                      border: '2px solid rgba(234, 179, 8, 0.4)'
                    }}
                  >
                    <i className="bi bi-camera-video-fill fs-2"></i>
                  </div>
                </div>

                <div className="d-flex justify-content-center mb-2">
                  <span className="badge rounded-pill px-3 py-1 d-inline-flex align-items-center gap-1.5 fw-semibold" style={{ fontSize: '11px', backgroundColor: 'rgba(34, 197, 94, 0.15)', color: '#22c55e', border: '1px solid rgba(34, 197, 94, 0.3)' }}>
                    <span className="rounded-circle" style={{ width: '6px', height: '6px', backgroundColor: '#22c55e' }}></span>
                    Live Mentor Channel Available
                  </span>
                </div>

                <h4 className="fw-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                  {mentorConfig.title || '1-on-1 Mentor Connect'}
                </h4>
                <p className="text-secondary small mb-3">
                  Have doubts about your project, coding assignments, or placement prep? Connect directly with our lead industry instructors.
                </p>

                {/* Timing Badge */}
                <div className="p-2.5 rounded-3 border mb-3 text-start d-flex align-items-center gap-2" style={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--card-border)' }}>
                  <i className="bi bi-calendar2-week-fill text-warning fs-5"></i>
                  <div>
                    <strong className="d-block small" style={{ color: 'var(--text-primary)' }}>Session Schedule</strong>
                    <span className="text-muted small" style={{ fontSize: '12px' }}>{mentorConfig.timing || 'Daily 6:00 PM – 8:00 PM IST'}</span>
                  </div>
                </div>

                {/* Meeting Link Preview with Copy */}
                <div className="p-2.5 rounded-3 border mb-4 d-flex align-items-center justify-content-between gap-2" style={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--card-border)' }}>
                  <div className="text-truncate text-start font-monospace small" style={{ color: 'var(--text-secondary)' }}>
                    <i className="bi bi-link-45deg me-1"></i>
                    {mentorConfig.meeting_link || 'https://meet.google.com/new'}
                  </div>
                  <button 
                    type="button" 
                    className="btn btn-sm btn-outline-secondary rounded-pill px-2.5 py-1 text-nowrap fw-semibold"
                    style={{ fontSize: '11px' }}
                    onClick={() => {
                      navigator.clipboard.writeText(mentorConfig.meeting_link || 'https://meet.google.com/new');
                      setIsCopied(true);
                      setTimeout(() => setIsCopied(false), 2500);
                    }}
                  >
                    <i className={`bi ${isCopied ? 'bi-check-lg text-success' : 'bi-clipboard'}`}></i> {isCopied ? 'Copied!' : 'Copy'}
                  </button>
                </div>

                {/* Actions */}
                <div className="d-flex flex-column gap-2">
                  <a 
                    href={mentorConfig.meeting_link || 'https://meet.google.com/new'}
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="btn w-100 py-2.5 fw-bold text-dark rounded-3 shadow-sm d-flex align-items-center justify-content-center gap-2"
                    style={{ backgroundColor: '#eab308', borderColor: '#eab308' }}
                  >
                    <span>Join Live Mentor Session</span>
                    <i className="bi bi-box-arrow-up-right"></i>
                  </a>
                  <button 
                    type="button" 
                    className="btn btn-sm text-secondary"
                    onClick={() => {
                      setIsMentorModalOpen(false);
                      setIsCopied(false);
                    }}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;

