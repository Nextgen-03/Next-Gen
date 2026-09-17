import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_URL } from '../config';

const Placements = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Add Job Form State
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [logo, setLogo] = useState('💼');
  const [location, setLocation] = useState('');
  const [salary, setSalary] = useState('');
  const [type, setType] = useState('Full-Time');
  const [category, setCategory] = useState('all');
  const [description, setDescription] = useState('');
  const [requirementsInput, setRequirementsInput] = useState('');
  const [benefitsInput, setBenefitsInput] = useState('');
  const [keywordsInput, setKeywordsInput] = useState('');
  const [url, setUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const fetchJobs = async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('admin_token');
      const res = await axios.get(`${API_URL}/api/admin/jobs`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setJobs(res.data);
    } catch (err) {
      console.error('Error fetching admin jobs:', err);
      setError(err.response?.data?.message || 'Failed to load jobs. Make sure you are authenticated.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const handleAddJob = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!title || !company) {
      setFormError('Job Title and Company are required.');
      return;
    }

    // Process requirements, benefits, and keywords
    const requirements = requirementsInput
      .split('\n')
      .map(item => item.trim())
      .filter(item => item.length > 0);
      
    const benefits = benefitsInput
      .split('\n')
      .map(item => item.trim())
      .filter(item => item.length > 0);

    const keywords = keywordsInput
      .split(',')
      .map(item => item.trim())
      .filter(item => item.length > 0);

    setSubmitting(true);
    try {
      const token = localStorage.getItem('admin_token');
      await axios.post(
        `${API_URL}/api/admin/jobs`,
        {
          title,
          company,
          logo,
          location,
          salary,
          type,
          category,
          description,
          requirements,
          benefits,
          keywords,
          url
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setFormSuccess('Job posting created successfully!');
      
      // Reset form
      setTitle('');
      setCompany('');
      setLogo('💼');
      setLocation('');
      setSalary('');
      setType('Full-Time');
      setCategory('all');
      setDescription('');
      setRequirementsInput('');
      setBenefitsInput('');
      setKeywordsInput('');
      setUrl('');
      
      fetchJobs();

      setTimeout(() => {
        setShowModal(false);
        setFormSuccess('');
      }, 1500);
    } catch (err) {
      console.error('Error adding job:', err);
      setFormError(err.response?.data?.message || 'Failed to create job posting.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteJob = async (id, jobTitle) => {
    if (!window.confirm(`Are you sure you want to remove the job posting for "${jobTitle}"?`)) {
      return;
    }

    try {
      const token = localStorage.getItem('admin_token');
      await axios.delete(`${API_URL}/api/admin/jobs/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setJobs(jobs.filter(job => job.id !== id));
    } catch (err) {
      console.error('Error deleting job:', err);
      alert(err.response?.data?.message || 'Failed to delete job posting.');
    }
  };

  const filteredJobs = jobs.filter(job => 
    job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    job.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
    job.location.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="pb-5">
      {/* Page Header */}
      <div className="d-flex justify-content-between flex-wrap flex-md-nowrap align-items-center pt-3 pb-2 mb-4 border-bottom">
        <div>
          <h1 className="h2 fw-bold text-dark mb-1">Placement Board</h1>
          <p className="text-muted small">Manage local jobs, internships, and placement listings for students.</p>
        </div>
        <button 
          onClick={() => setShowModal(true)} 
          className="btn btn-primary d-flex align-items-center gap-2 px-3 py-2 shadow-sm rounded-3"
        >
          <i className="bi bi-briefcase-fill"></i>
          <span>Create Custom Job</span>
        </button>
      </div>

      {/* Stats Counter */}
      <div className="row g-4 mb-4">
        <div className="col-md-4 col-sm-6">
          <div className="card shadow-sm border-0 bg-white">
            <div className="card-body d-flex align-items-center gap-3 py-3.5">
              <div className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center" style={{ width: '48px', height: '48px', fontSize: '1.4rem' }}>
                <i className="bi bi-briefcase-fill"></i>
              </div>
              <div>
                <h6 className="text-muted mb-0 small uppercase fw-bold tracking-wide">Custom Job Openings</h6>
                <h3 className="mb-0 fw-bold text-dark">{jobs.length}</h3>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Table and Filter Card */}
      <div className="card border-0 shadow-sm bg-white">
        <div className="card-body p-4">
          {/* Filters Bar */}
          <div className="row g-3 justify-content-between align-items-center mb-4">
            <div className="col-md-5">
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0 text-muted">
                  <i className="bi bi-search"></i>
                </span>
                <input 
                  type="text" 
                  className="form-control bg-light border-start-0 py-2" 
                  placeholder="Search jobs by title, company, location..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            <div className="col-auto">
              <button onClick={fetchJobs} className="btn btn-outline-secondary d-flex align-items-center gap-1.5 py-2 px-3">
                <i className="bi bi-arrow-clockwise"></i>
                Refresh List
              </button>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="alert alert-danger mb-4" role="alert">
              <i className="bi bi-exclamation-triangle-fill me-2"></i>
              {error}
            </div>
          )}

          {/* Table list */}
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
              <p className="mt-2 text-muted small">Loading placement cell jobs...</p>
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <i className="bi bi-briefcase fs-1 d-block mb-3 text-secondary opacity-50"></i>
              No jobs posted yet. Click "Create Custom Job" to get started.
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead className="table-light">
                  <tr>
                    <th scope="col" className="py-3 px-3">Job Listing</th>
                    <th scope="col" className="py-3">Type / Category</th>
                    <th scope="col" className="py-3">Salary & Location</th>
                    <th scope="col" className="py-3 text-end px-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredJobs.map(job => (
                    <tr key={job.id}>
                      <td className="px-3 py-3">
                        <div className="d-flex align-items-center gap-3">
                          <div className="bg-light rounded-3 d-flex align-items-center justify-content-center border" style={{ width: '40px', height: '40px', fontSize: '1.2rem' }}>
                            {job.logo || '💼'}
                          </div>
                          <div>
                            <h6 className="mb-0 fw-bold text-dark">{job.title}</h6>
                            <small className="text-muted">{job.company}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge bg-primary bg-opacity-10 text-primary-emphasis border border-primary border-opacity-10 rounded-pill px-2.5 py-1 small fw-semibold me-2">
                          {job.type}
                        </span>
                        <span className="badge bg-secondary bg-opacity-10 text-secondary-emphasis border border-secondary border-opacity-10 rounded-pill px-2.5 py-1 small fw-semibold uppercase" style={{ fontSize: '10px' }}>
                          {job.category}
                        </span>
                      </td>
                      <td>
                        <div className="small fw-bold text-success mb-0.5"><i className="bi bi-cash-coin me-1"></i>{job.salary}</div>
                        <div className="small text-muted"><i className="bi bi-geo-alt me-1 text-danger"></i>{job.location}</div>
                      </td>
                      <td className="text-end px-3">
                        <button 
                          onClick={() => handleDeleteJob(job.id, job.title)} 
                          className="btn btn-outline-danger btn-sm rounded-circle p-2 d-inline-flex align-items-center justify-content-center"
                          style={{ width: '32px', height: '32px' }}
                          title="Delete Job"
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal Form */}
      {showModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-lg rounded-4">
              <div className="modal-header border-bottom py-3 px-4">
                <h5 className="modal-title fw-bold text-dark"><i className="bi bi-briefcase-fill text-primary me-2"></i>Post New Job</h5>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>
              
              <form onSubmit={handleAddJob}>
                <div className="modal-body p-4" style={{ maxHeight: 'calc(100vh - 200px)', overflowY: 'auto' }}>
                  {formError && (
                    <div className="alert alert-danger" role="alert">
                      {formError}
                    </div>
                  )}
                  {formSuccess && (
                    <div className="alert alert-success" role="alert">
                      {formSuccess}
                    </div>
                  )}

                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label small fw-bold">Job Title *</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        required 
                        placeholder="e.g. Generative AI Developer"
                        value={title} 
                        onChange={(e) => setTitle(e.target.value)} 
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-bold">Company Name *</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        required 
                        placeholder="e.g. Zorvixe Tech"
                        value={company} 
                        onChange={(e) => setCompany(e.target.value)} 
                      />
                    </div>
                    
                    <div className="col-md-4">
                      <label className="form-label small fw-bold">Logo Emoji</label>
                      <input 
                        type="text" 
                        className="form-control text-center" 
                        placeholder="💼"
                        maxLength="4"
                        value={logo} 
                        onChange={(e) => setLogo(e.target.value)} 
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-bold">Location</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        placeholder="e.g. Bengaluru Office / Remote"
                        value={location} 
                        onChange={(e) => setLocation(e.target.value)} 
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-bold">Salary Package</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        placeholder="e.g. ₹12 - ₹18 LPA"
                        value={salary} 
                        onChange={(e) => setSalary(e.target.value)} 
                      />
                    </div>

                    <div className="col-md-4">
                      <label className="form-label small fw-bold">Job Type</label>
                      <select className="form-select" value={type} onChange={(e) => setType(e.target.value)}>
                        <option value="Full-Time">Full-Time</option>
                        <option value="Internship">Internship</option>
                        <option value="Contract">Contract</option>
                        <option value="Part-Time">Part-Time</option>
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-bold">Category</label>
                      <select className="form-select" value={category} onChange={(e) => setCategory(e.target.value)}>
                        <option value="all">General / All</option>
                        <option value="ai">AI / Machine Learning</option>
                        <option value="frontend">Frontend Development</option>
                        <option value="backend">Backend Development</option>
                        <option value="fullstack">Full-Stack (MERN)</option>
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-bold">Redirect Apply URL (Optional)</label>
                      <input 
                        type="url" 
                        className="form-control" 
                        placeholder="https://company.com/careers/job-1"
                        value={url} 
                        onChange={(e) => setUrl(e.target.value)} 
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-bold">Skills Keywords (Comma separated)</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        placeholder="e.g. React, JavaScript, Node.js, Python, Git"
                        value={keywordsInput} 
                        onChange={(e) => setKeywordsInput(e.target.value)} 
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-bold">Job Description</label>
                      <textarea 
                        className="form-control" 
                        rows="4" 
                        placeholder="Provide summary of the role, responsibilities..."
                        value={description} 
                        onChange={(e) => setDescription(e.target.value)} 
                      ></textarea>
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-bold">Key Requirements (One requirement per line)</label>
                      <textarea 
                        className="form-control" 
                        rows="3" 
                        placeholder="e.g. Strong proficiency in JavaScript.&#10;Experience with REST APIs."
                        value={requirementsInput} 
                        onChange={(e) => setRequirementsInput(e.target.value)} 
                      ></textarea>
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-bold">Benefits & Perks (One benefit per line)</label>
                      <textarea 
                        className="form-control" 
                        rows="3" 
                        placeholder="e.g. Work from home flexible schedules.&#10;Health insurance & wellness budget."
                        value={benefitsInput} 
                        onChange={(e) => setBenefitsInput(e.target.value)} 
                      ></textarea>
                    </div>
                  </div>
                </div>
                
                <div className="modal-footer border-top py-3 px-4">
                  <button type="button" className="btn btn-light rounded-pill px-4" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary rounded-pill px-4 text-white" disabled={submitting}>
                    {submitting ? (
                      <><span className="spinner-border spinner-border-sm me-2" role="status"></span>Saving...</>
                    ) : (
                      'Post Job Listing'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Placements;
