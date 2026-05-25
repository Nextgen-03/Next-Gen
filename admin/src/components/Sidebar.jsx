import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';

const Sidebar = () => {
  const navigate = useNavigate();

  const handleLogout = (e) => {
    e.preventDefault();
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    navigate('/login');
  };

  return (
    <div className="sidebar d-flex flex-column flex-shrink-0">
      <div className="p-3 mb-4 d-flex align-items-center gap-2 border-bottom border-secondary">
        <div className="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center" style={{width: '32px', height: '32px'}}>
          <i className="bi bi-robot"></i>
        </div>
        <span className="fs-5 fw-bold">NextGen Admin</span>
      </div>
      
      <ul className="nav nav-pills flex-column mb-auto">
        <li className="nav-item">
          <NavLink to="/" className="sidebar-nav-link" end>
            <i className="bi bi-speedometer2"></i>
            Dashboard
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink to="/add-course" className="sidebar-nav-link">
            <i className="bi bi-journal-plus"></i>
            Add Course Material
          </NavLink>
        </li>
        <li className="nav-item">
          <a href="#" className="sidebar-nav-link">
            <i className="bi bi-people"></i>
            Students
          </a>
        </li>
        <li className="nav-item">
          <a href="#" className="sidebar-nav-link">
            <i className="bi bi-bar-chart"></i>
            Analytics
          </a>
        </li>
        <li className="nav-item">
          <a href="#" className="sidebar-nav-link">
            <i className="bi bi-gear"></i>
            Settings
          </a>
        </li>
      </ul>
      
      <div className="p-3 border-top border-secondary">
        <a href="#" className="sidebar-nav-link" onClick={handleLogout}>
          <i className="bi bi-box-arrow-left"></i>
          Logout
        </a>
      </div>
    </div>
  );
};

export default Sidebar;
