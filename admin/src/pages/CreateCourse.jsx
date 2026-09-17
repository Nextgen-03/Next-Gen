import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config';

const CreateCourse = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  const [course, setCourse] = useState({
    title: '',
    description: '',
    category: 'AI & Data Science',
    difficulty: 'Beginner',
    status: 'Published'
  });

  const getAuthHeaders = () => {
    const token = localStorage.getItem('admin_token');
    return {
      headers: {
        Authorization: `Bearer ${token}`
      }
    };
  };

  const showMsg = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 5000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData();
    formData.append('title', course.title);
    formData.append('description', course.description);
    formData.append('category', course.category);
    formData.append('difficulty', course.difficulty);
    formData.append('status', course.status);

    try {
      const res = await axios.post(`${API_URL}/api/courses`, formData, {
        headers: {
          ...getAuthHeaders().headers,
          'Content-Type': 'multipart/form-data'
        }
      });
      showMsg('Course created successfully!');
      
      // Dispatch custom event to notify Sidebar to reload courses list
      window.dispatchEvent(new Event('coursesUpdated'));
      // Navigate to the newly created course workspace
      setTimeout(() => {
        navigate(`/course/${res.data.course.id}`);
      }, 1000);
    } catch (err) {
      console.error(err);
      showMsg(err.response?.data?.message || 'Failed to create course', 'danger');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card shadow-sm rounded-4 p-4 bg-white border-0 w-100" style={{ boxShadow: '0 8px 30px rgba(0, 0, 0, 0.035)' }}>
      <div className="border-bottom pb-2 mb-3">
        <h5 className="fw-bold text-dark mb-0.5" style={{ fontSize: '1.1rem' }}>
          <i className="bi bi-folder-plus text-primary me-2"></i>
          Create New Course Track
        </h5>
        <p className="text-muted mb-0" style={{ fontSize: '11px' }}>Fill in the fields below to register a new course in the curriculum catalog.</p>
      </div>

      {message.text && (
        <div className="alert alert-sm py-1.5 px-3 mb-3 alert-dismissible fade show" style={{ fontSize: '11px' }} role="alert">
          {message.text}
          <button type="button" className="btn-close py-2" onClick={() => setMessage({ text: '', type: '' })}></button>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="row g-2.5">
          <div className="col-12">
            <div className="mb-2">
              <label className="form-label fw-semibold text-secondary mb-1" style={{ fontSize: '11px' }}>Course Title</label>
              <input 
                type="text" 
                className="form-control form-control-sm" 
                required
                placeholder="e.g. Advanced Machine Learning A-Z"
                value={course.title} 
                onChange={(e) => setCourse({ ...course, title: e.target.value })}
              />
            </div>

            <div className="mb-2">
              <label className="form-label fw-semibold text-secondary mb-1" style={{ fontSize: '11px' }}>Description</label>
              <textarea 
                className="form-control form-control-sm" 
                rows="4" 
                placeholder="Write a course overview, target audience information, and primary learning outcomes..."
                required
                value={course.description} 
                onChange={(e) => setCourse({ ...course, description: e.target.value })}
              />
            </div>
          </div>

          <div className="col-md-4">
            <div className="mb-2">
              <label className="form-label fw-semibold text-secondary mb-1" style={{ fontSize: '11px' }}>Category</label>
              <select 
                className="form-select form-select-sm" 
                value={course.category}
                onChange={(e) => setCourse({ ...course, category: e.target.value })}
              >
                <option value="AI & Data Science">AI & Data Science</option>
                <option value="Fullstack Development">Fullstack Development</option>
                <option value="Cloud Engineering">Cloud Engineering</option>
                <option value="Cybersecurity">Cybersecurity</option>
                <option value="System Design">System Design</option>
              </select>
            </div>
          </div>

          <div className="col-md-4">
            <div className="mb-2">
              <label className="form-label fw-semibold text-secondary mb-1" style={{ fontSize: '11px' }}>Difficulty</label>
              <select 
                className="form-select form-select-sm" 
                value={course.difficulty}
                onChange={(e) => setCourse({ ...course, difficulty: e.target.value })}
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div className="col-md-4">
            <div className="mb-3">
              <label className="form-label fw-semibold text-secondary mb-1" style={{ fontSize: '11px' }}>Publication Status</label>
              <select 
                className="form-select form-select-sm" 
                value={course.status}
                onChange={(e) => setCourse({ ...course, status: e.target.value })}
              >
                <option value="Published">Published</option>
                <option value="Draft">Draft</option>
              </select>
            </div>
          </div>
        </div>

        <div className="border-top pt-2.5 d-flex gap-2 justify-content-end">
          <button 
            type="button" 
            className="btn btn-sm btn-outline-secondary px-3.5 fw-semibold"
            style={{ fontSize: '11px' }}
            disabled={loading}
            onClick={() => navigate('/')}
          >
            Cancel
          </button>
          <button 
            type="submit" 
            className="btn btn-sm btn-primary px-4 fw-bold"
            style={{ fontSize: '11px' }}
            disabled={loading}
          >
            {loading ? (
              <><span className="spinner-border spinner-border-sm me-1.5" role="status" aria-hidden="true"></span>Creating...</>
            ) : 'Create Course Track'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateCourse;
