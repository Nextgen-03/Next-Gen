import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config';

const Dashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalStudents: 0,
    activeCourses: 0,
    totalVideos: 0,
    totalDocuments: 0
  });
  const [recentCourses, setRecentCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchDashboardStats = async (silent = false) => {
    if (!silent) setLoading(true);
    else setIsRefreshing(true);
    setError('');

    try {
      const token = localStorage.getItem('admin_token');
      const res = await axios.get(`${API_URL}/api/admin/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (res.data) {
        setStats(res.data.stats || {
          totalStudents: 0,
          activeCourses: 0,
          totalVideos: 0,
          totalDocuments: 0
        });
        setRecentCourses(res.data.recentCourses || []);
      }
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
      setError(err.response?.data?.message || 'Failed to fetch dashboard data. Please try again.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const handleEditCourse = (courseId) => {
    navigate(`/course/${courseId}`);
  };

  if (loading) {
    return (
      <div className="d-flex flex-column justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="spinner-border text-primary" role="status" style={{ width: '3rem', height: '3rem' }}>
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-3 text-muted fw-semibold">Loading dashboard stats...</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="d-flex justify-content-between flex-wrap flex-md-nowrap align-items-center pt-3 pb-2 mb-4 border-bottom">
        <div>
          <h1 className="h2 fw-bold text-dark">Dashboard</h1>
          <p className="text-muted small mb-0">Overview of the NextGen platform performance and statistics.</p>
        </div>
        <div className="btn-toolbar mb-2 mb-md-0">
          <button 
            type="button" 
            className="btn btn-outline-secondary d-flex align-items-center gap-2 shadow-sm rounded-3 px-3 py-2"
            onClick={() => fetchDashboardStats(true)}
            disabled={isRefreshing}
          >
            <i className={`bi bi-arrow-clockwise ${isRefreshing ? 'spin-animation' : ''}`}></i>
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh Stats'}</span>
          </button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="alert alert-danger shadow-sm mb-4 d-flex align-items-center gap-2" role="alert">
          <i className="bi bi-exclamation-triangle-fill fs-5"></i>
          <div>{error}</div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="row g-4 mb-4">
        {/* Total Students */}
        <div className="col-md-3">
          <div className="card h-100 border-0 shadow-sm" style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #3730a3 100%)', color: 'white' }}>
            <div className="card-body p-4 position-relative overflow-hidden">
              <div className="position-absolute end-0 bottom-0 opacity-10" style={{ transform: 'translate(10%, 10%)' }}>
                <i className="bi bi-people" style={{ fontSize: '7rem' }}></i>
              </div>
              <div className="d-flex justify-content-between align-items-start mb-3">
                <span className="badge bg-white bg-opacity-20 text-white rounded-pill px-2.5 py-1 small fw-semibold">Platform Users</span>
                <i className="bi bi-people fs-4 text-white text-opacity-75"></i>
              </div>
              <h5 className="card-title text-white text-opacity-75 mb-1 small uppercase tracking-wider">Total Students</h5>
              <h2 className="mb-0 fw-bold">{stats.totalStudents.toLocaleString()}</h2>
              <div className="mt-3 text-white text-opacity-50 small d-flex align-items-center gap-1">
                <i className="bi bi-graph-up-arrow"></i>
                <span>Registered Students</span>
              </div>
            </div>
          </div>
        </div>

        {/* Active Courses */}
        <div className="col-md-3">
          <div className="card h-100 border-0 shadow-sm" style={{ background: 'linear-gradient(135deg, #10b981 0%, #065f46 100%)', color: 'white' }}>
            <div className="card-body p-4 position-relative overflow-hidden">
              <div className="position-absolute end-0 bottom-0 opacity-10" style={{ transform: 'translate(10%, 10%)' }}>
                <i className="bi bi-journal-check" style={{ fontSize: '7rem' }}></i>
              </div>
              <div className="d-flex justify-content-between align-items-start mb-3">
                <span className="badge bg-white bg-opacity-20 text-white rounded-pill px-2.5 py-1 small fw-semibold">Live Tracks</span>
                <i className="bi bi-journal-check fs-4 text-white text-opacity-75"></i>
              </div>
              <h5 className="card-title text-white text-opacity-75 mb-1 small uppercase tracking-wider">Active Courses</h5>
              <h2 className="mb-0 fw-bold">{stats.activeCourses}</h2>
              <div className="mt-3 text-white text-opacity-50 small d-flex align-items-center gap-1">
                <i className="bi bi-check-circle"></i>
                <span>Published Tracks</span>
              </div>
            </div>
          </div>
        </div>

        {/* Total Videos */}
        <div className="col-md-3">
          <div className="card h-100 border-0 shadow-sm" style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)', color: 'white' }}>
            <div className="card-body p-4 position-relative overflow-hidden">
              <div className="position-absolute end-0 bottom-0 opacity-10" style={{ transform: 'translate(10%, 10%)' }}>
                <i className="bi bi-file-earmark-play" style={{ fontSize: '7rem' }}></i>
              </div>
              <div className="d-flex justify-content-between align-items-start mb-3">
                <span className="badge bg-white bg-opacity-20 text-white rounded-pill px-2.5 py-1 small fw-semibold">Video Lectures</span>
                <i className="bi bi-file-earmark-play fs-4 text-white text-opacity-75"></i>
              </div>
              <h5 className="card-title text-white text-opacity-75 mb-1 small uppercase tracking-wider">Total Videos</h5>
              <h2 className="mb-0 fw-bold">{stats.totalVideos}</h2>
              <div className="mt-3 text-white text-opacity-50 small d-flex align-items-center gap-1">
                <i className="bi bi-play-circle"></i>
                <span>Uploaded Lectures</span>
              </div>
            </div>
          </div>
        </div>

        {/* Documents */}
        <div className="col-md-3">
          <div className="card h-100 border-0 shadow-sm" style={{ background: 'linear-gradient(135deg, #0ea5e9 0%, #0369a1 100%)', color: 'white' }}>
            <div className="card-body p-4 position-relative overflow-hidden">
              <div className="position-absolute end-0 bottom-0 opacity-10" style={{ transform: 'translate(10%, 10%)' }}>
                <i className="bi bi-file-earmark-pdf" style={{ fontSize: '7rem' }}></i>
              </div>
              <div className="d-flex justify-content-between align-items-start mb-3">
                <span className="badge bg-white bg-opacity-20 text-white rounded-pill px-2.5 py-1 small fw-semibold">Resources</span>
                <i className="bi bi-file-earmark-pdf fs-4 text-white text-opacity-75"></i>
              </div>
              <h5 className="card-title text-white text-opacity-75 mb-1 small uppercase tracking-wider">Documents</h5>
              <h2 className="mb-0 fw-bold">{stats.totalDocuments}</h2>
              <div className="mt-3 text-white text-opacity-50 small d-flex align-items-center gap-1">
                <i className="bi bi-files"></i>
                <span>Supplements & PDFs</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Courses List */}
      <div className="card border-0 shadow-sm rounded-3">
        <div className="card-body p-4">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <div>
              <h5 className="card-title fw-bold text-dark mb-1">Recent Courses Overview</h5>
              <p className="text-muted small mb-0">List of newly created or updated courses and their current enrollment status.</p>
            </div>
          </div>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light text-secondary small uppercase">
                <tr>
                  <th className="py-3 px-4">Course Name</th>
                  <th className="py-3">Category</th>
                  <th className="py-3">Students Enrolled</th>
                  <th className="py-3">Status</th>
                  <th className="py-3 px-4 text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {recentCourses.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center py-5 text-muted">
                      <i className="bi bi-journal-x fs-2 mb-3 d-block text-secondary text-opacity-50"></i>
                      No courses found in database.
                    </td>
                  </tr>
                ) : (
                  recentCourses.map((course) => (
                    <tr key={course.id} className="transition-all">
                      <td className="py-3 px-4 fw-semibold text-dark">{course.title}</td>
                      <td className="py-3"><span className="badge bg-light text-dark border px-2.5 py-1.5">{course.category}</span></td>
                      <td className="py-3">
                        <div className="d-flex align-items-center gap-2">
                          <i className="bi bi-people text-muted"></i>
                          <span>{course.students}</span>
                        </div>
                      </td>
                      <td className="py-3">
                        <span className={`badge px-2.5 py-1.5 rounded-pill ${
                          course.status === 'Published' ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning-emphasis'
                        }`}>
                          {course.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-end">
                        <button 
                          onClick={() => handleEditCourse(course.id)} 
                          className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1 rounded-pill px-3 py-1"
                        >
                          <i className="bi bi-pencil-square"></i>
                          <span>Manage</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
