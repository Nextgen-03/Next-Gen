import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_URL } from '../config';

const Settings = () => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Visibility toggles
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Profile Info
  const [adminUser, setAdminUser] = useState(null);

  useEffect(() => {
    const userString = localStorage.getItem('admin_user');
    if (userString) {
      try {
        setAdminUser(JSON.parse(userString));
      } catch (e) {
        console.error('Failed to parse user info', e);
      }
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Client-side validations
    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('All fields are required.');
      return;
    }

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New password and confirm password do not match.');
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem('admin_token');
      const response = await axios.post(
        `${API_URL}/api/admin/change-password`,
        { currentPassword, newPassword },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setSuccess(response.data.message || 'Password updated successfully!');
      
      // Clear form inputs
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      console.error('Change password error:', err);
      if (err.response && err.response.data && err.response.data.message) {
        setError(err.response.data.message);
      } else {
        setError('Failed to update password. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="d-flex justify-content-between flex-wrap flex-md-nowrap align-items-center pt-3 pb-2 mb-4 border-bottom">
        <div>
          <h1 className="h2 fw-bold text-dark">Settings</h1>
          <p className="text-muted small mb-0">Manage your administrator account credentials and security settings.</p>
        </div>
      </div>

      <div className="row g-4">
        {/* Left Side: Profile Summary Card */}
        <div className="col-lg-4">
          <div className="card border-0 shadow-sm rounded-3 h-100">
            <div className="card-body p-4 text-center d-flex flex-column align-items-center justify-content-center">
              <div className="position-relative mb-3">
                <img 
                  src="https://randomuser.me/api/portraits/men/32.jpg" 
                  alt="Admin Avatar" 
                  width="100" 
                  height="100" 
                  className="rounded-circle shadow-sm border border-3 border-primary" 
                />
                <span className="position-absolute bottom-0 end-0 bg-success border border-white border-2 rounded-circle p-2" title="Active"></span>
              </div>
              <h5 className="fw-bold text-dark mb-1">{adminUser?.name || 'Administrator'}</h5>
              <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-1.5 mb-3 small fw-semibold uppercase tracking-wider">
                {adminUser?.role?.toUpperCase() || 'ADMIN'}
              </span>
              
              <div className="w-100 border-top pt-3 mt-2 text-start">
                <div className="mb-2">
                  <small className="text-muted d-block">Email Address</small>
                  <span className="fw-semibold text-dark">{adminUser?.email || 'admin@nextgen.com'}</span>
                </div>
                <div>
                  <small className="text-muted d-block">Joined Date</small>
                  <span className="fw-semibold text-dark">
                    {adminUser?.created_at ? new Date(adminUser.created_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    }) : 'N/A'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Change Password Card */}
        <div className="col-lg-8">
          <div className="card border-0 shadow-sm rounded-3">
            <div className="card-body p-4">
              <h5 className="card-title fw-bold text-dark mb-3">
                <i className="bi bi-shield-lock me-2 text-primary"></i>
                Change Password
              </h5>
              <p className="text-muted small mb-4">
                Update your account password to maintain server and portal security.
              </p>

              {/* Success Alert */}
              {success && (
                <div className="alert alert-success shadow-sm mb-4 d-flex align-items-center gap-2" role="alert">
                  <i className="bi bi-check-circle-fill fs-5 text-success"></i>
                  <div>{success}</div>
                </div>
              )}

              {/* Error Alert */}
              {error && (
                <div className="alert alert-danger shadow-sm mb-4 d-flex align-items-center gap-2" role="alert">
                  <i className="bi bi-exclamation-triangle-fill fs-5 text-danger"></i>
                  <div>{error}</div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="needs-validation">
                {/* Current Password */}
                <div className="mb-3">
                  <label className="form-label fw-semibold text-secondary small">Current Password</label>
                  <div className="input-group">
                    <span className="input-group-text bg-light border-end-0 text-muted">
                      <i className="bi bi-key"></i>
                    </span>
                    <input
                      type={showCurrent ? 'text' : 'password'}
                      className="form-control bg-light border-start-0 border-end-0 py-2"
                      placeholder="Enter current password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      disabled={loading}
                      required
                    />
                    <button
                      type="button"
                      className="btn btn-light border border-start-0 text-muted"
                      onClick={() => setShowCurrent(!showCurrent)}
                      disabled={loading}
                    >
                      <i className={`bi bi-eye${showCurrent ? '-slash' : ''}`}></i>
                    </button>
                  </div>
                </div>

                {/* New Password */}
                <div className="mb-3">
                  <label className="form-label fw-semibold text-secondary small">New Password</label>
                  <div className="input-group">
                    <span className="input-group-text bg-light border-end-0 text-muted">
                      <i className="bi bi-lock"></i>
                    </span>
                    <input
                      type={showNew ? 'text' : 'password'}
                      className="form-control bg-light border-start-0 border-end-0 py-2"
                      placeholder="At least 6 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      disabled={loading}
                      required
                    />
                    <button
                      type="button"
                      className="btn btn-light border border-start-0 text-muted"
                      onClick={() => setShowNew(!showNew)}
                      disabled={loading}
                    >
                      <i className={`bi bi-eye${showNew ? '-slash' : ''}`}></i>
                    </button>
                  </div>
                </div>

                {/* Confirm New Password */}
                <div className="mb-4">
                  <label className="form-label fw-semibold text-secondary small">Confirm New Password</label>
                  <div className="input-group">
                    <span className="input-group-text bg-light border-end-0 text-muted">
                      <i className="bi bi-shield-check"></i>
                    </span>
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      className="form-control bg-light border-start-0 border-end-0 py-2"
                      placeholder="Repeat new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      disabled={loading}
                      required
                    />
                    <button
                      type="button"
                      className="btn btn-light border border-start-0 text-muted"
                      onClick={() => setShowConfirm(!showConfirm)}
                      disabled={loading}
                    >
                      <i className={`bi bi-eye${showConfirm ? '-slash' : ''}`}></i>
                    </button>
                  </div>
                </div>

                {/* Submit button */}
                <div className="d-flex justify-content-end">
                  <button
                    type="submit"
                    className="btn btn-primary d-inline-flex align-items-center gap-2 px-4 py-2 shadow-sm rounded-pill fw-semibold"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                        <span>Saving Changes...</span>
                      </>
                    ) : (
                      <>
                        <i className="bi bi-save"></i>
                        <span>Update Password</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
