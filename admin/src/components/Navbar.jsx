import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const Navbar = () => {
  const navigate = useNavigate();
  const userString = localStorage.getItem('admin_user');
  let adminName = "Admin User";

  if (userString) {
    try {
      const user = JSON.parse(userString);
      adminName = user.name || adminName;
    } catch (e) {
      console.error("Error parsing user from localStorage:", e);
    }
  }

  const [adminAvatar, setAdminAvatar] = useState(() => localStorage.getItem('admin_avatar') || 'https://randomuser.me/api/portraits/men/32.jpg');

  useEffect(() => {
    const handleAvatarUpdate = () => {
      setAdminAvatar(localStorage.getItem('admin_avatar') || 'https://randomuser.me/api/portraits/men/32.jpg');
    };
    window.addEventListener('admin_avatar_updated', handleAvatarUpdate);
    return () => window.removeEventListener('admin_avatar_updated', handleAvatarUpdate);
  }, []);

  const handleLogout = (e) => {
    e.preventDefault();
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    navigate('/login');
  };

  return (
    <nav className="navbar navbar-expand-lg bg-white border-bottom px-4 py-3 shadow-sm">
      <div className="container-fluid p-0">
        <form className="d-flex w-50" role="search">
          <div className="input-group">
            <span className="input-group-text bg-light border-end-0">
              <i className="bi bi-search text-muted"></i>
            </span>
            <input className="form-control bg-light border-start-0" type="search" placeholder="Search..." aria-label="Search" />
          </div>
        </form>
        
        <div className="ms-auto d-flex align-items-center gap-3">
          <button className="btn btn-light position-relative rounded-circle">
            <i className="bi bi-bell"></i>
            <span className="position-absolute top-0 start-100 translate-middle p-1 bg-danger border border-light rounded-circle">
              <span className="visually-hidden">New alerts</span>
            </span>
          </button>
          <div className="dropdown">
            <a href="#" className="d-flex align-items-center text-decoration-none dropdown-toggle text-dark" data-bs-toggle="dropdown" aria-expanded="false">
              {adminAvatar && adminAvatar !== 'none' ? (
                <img 
                  src={adminAvatar} 
                  alt="" 
                  width="32" 
                  height="32" 
                  className="rounded-circle me-2" 
                  style={{ border: '2px solid #facc15', objectFit: 'cover' }} 
                />
              ) : (
                <div 
                  className="rounded-circle me-2 d-inline-flex align-items-center justify-content-center fw-bold" 
                  style={{ width: '32px', height: '32px', backgroundColor: 'rgba(250, 204, 21, 0.2)', border: '2px solid #facc15', color: '#854d0e', fontSize: '12px' }}
                >
                  {adminName.slice(0, 2).toUpperCase()}
                </div>
              )}
              <strong>{adminName}</strong>
            </a>
            <ul className="dropdown-menu dropdown-menu-end shadow">
              <li><a className="dropdown-item" href="#" onClick={(e) => { e.preventDefault(); navigate('/settings'); }}>Profile</a></li>
              <li><a className="dropdown-item" href="#" onClick={(e) => { e.preventDefault(); navigate('/settings'); }}>Settings</a></li>
              <li><hr className="dropdown-divider" /></li>
              <li><a className="dropdown-item" href="#" onClick={handleLogout}>Sign out</a></li>
            </ul>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
