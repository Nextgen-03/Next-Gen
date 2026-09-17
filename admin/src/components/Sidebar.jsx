import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config';
import NextGenLogo from './NextGenLogo';

const Sidebar = () => {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);

  const fetchCourses = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/courses`);
      setCourses(res.data);
    } catch (err) {
      console.error('Failed to fetch courses for sidebar:', err);
    }
  };

  useEffect(() => {
    fetchCourses();
    window.addEventListener('coursesUpdated', fetchCourses);
    return () => window.removeEventListener('coursesUpdated', fetchCourses);
  }, []);

  const handleLogout = (e) => {
    e.preventDefault();
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    navigate('/login');
  };

  return (
    <div className="sidebar d-flex flex-column flex-shrink-0">
      <div className="p-3 mb-3 d-flex align-items-center border-bottom border-secondary">
        <NextGenLogo size="18px" />
        <span className="badge bg-secondary text-light ms-auto" style={{ fontSize: '0.65rem', fontWeight: 'bold', letterSpacing: '0.5px' }}>ADMIN</span>
      </div>
      
      <ul className="nav nav-pills flex-column flex-nowrap sidebar-nav-list">
        <li className="nav-item">
          <NavLink to="/" className="sidebar-nav-link" end>
            <i className="bi bi-speedometer2"></i>
            Dashboard
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink to="/students" className="sidebar-nav-link">
            <i className="bi bi-people"></i>
            Students
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink to="/placements" className="sidebar-nav-link">
            <i className="bi bi-briefcase"></i>
            Manage Jobs
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink to="/settings" className="sidebar-nav-link">
            <i className="bi bi-gear"></i>
            Settings
          </NavLink>
        </li>

        {/* Dynamic Courses Management Section */}
        <li className="border-top border-secondary my-3"></li>
        
        <div className="px-3 mb-2 d-flex align-items-center justify-content-between text-muted" style={{ fontSize: '0.72rem', letterSpacing: '0.8px', fontWeight: 'bold' }}>
          <span>COURSES</span>
          <NavLink to="/course/new" className="text-light hover-opacity" title="Create Course">
            <i className="bi bi-plus-circle fs-6"></i>
          </NavLink>
        </div>
        <li className="nav-item">
          <NavLink to="/course/new" className="sidebar-nav-link text-primary-subtle fw-semibold">
            <i className="bi bi-folder-plus text-primary"></i>
            Create Course
          </NavLink>
        </li>

        {courses.map((course) => (
          <li key={course.id} className="nav-item">
            <NavLink to={`/course/${course.id}`} className="sidebar-nav-link text-truncate d-block" style={{ maxWidth: '100%' }} title={course.title}>
              <i className="bi bi-journal-bookmark text-secondary me-2"></i>
              {course.title}
            </NavLink>
          </li>
        ))}
      </ul>
      
      <div className="p-3 border-top border-secondary mt-auto">
        <a href="#" className="sidebar-nav-link" onClick={handleLogout}>
          <i className="bi bi-box-arrow-left"></i>
          Logout
        </a>
      </div>
    </div>
  );
};

export default Sidebar;
