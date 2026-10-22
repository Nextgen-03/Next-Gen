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
  const [avatarUrl, setAvatarUrl] = useState(() => localStorage.getItem('admin_avatar') || 'https://randomuser.me/api/portraits/men/32.jpg');
  const [photoMessage, setPhotoMessage] = useState('');
  const fileInputRef = React.useRef(null);

  // Mentor Connect State
  const [mentorLink, setMentorLink] = useState('');
  const [mentorTitle, setMentorTitle] = useState('Live 1-on-1 Mentor Connect');
  const [mentorTiming, setMentorTiming] = useState('Daily 6:00 PM – 8:00 PM IST');
  const [mentorActive, setMentorActive] = useState(true);
  const [mentorSaving, setMentorSaving] = useState(false);
  const [mentorSuccess, setMentorSuccess] = useState('');
  const [mentorError, setMentorError] = useState('');

  useEffect(() => {
    const userString = localStorage.getItem('admin_user');
    if (userString) {
      try {
        setAdminUser(JSON.parse(userString));
      } catch (e) {
        console.error('Failed to parse user info', e);
      }
    }

    // Fetch current mentor connect settings
    axios.get(`${API_URL}/api/mentor-connect`)
      .then(res => {
        if (res.data) {
          setMentorLink(res.data.meeting_link || '');
          setMentorTitle(res.data.title || 'Live 1-on-1 Mentor Connect');
          setMentorTiming(res.data.timing || 'Daily 6:00 PM – 8:00 PM IST');
          setMentorActive(res.data.is_active !== undefined ? res.data.is_active : true);
        }
      })
      .catch(err => console.error("Error loading mentor settings:", err));
  }, []);

  const handleSaveMentorSettings = async (e) => {
    e.preventDefault();
    setMentorError('');
    setMentorSuccess('');

    if (!mentorLink.trim()) {
      setMentorError('Please provide a valid meeting link URL (e.g. Google Meet or Zoom).');
      return;
    }

    setMentorSaving(true);
    try {
      const token = localStorage.getItem('admin_token');
      const res = await axios.put(
        `${API_URL}/api/mentor-connect`,
        {
          meeting_link: mentorLink.trim(),
          title: mentorTitle.trim(),
          timing: mentorTiming.trim(),
          is_active: mentorActive
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setMentorSuccess(res.data.message || 'Mentor Connect settings updated successfully!');
      setTimeout(() => setMentorSuccess(''), 4000);
    } catch (err) {
      console.error("Save mentor connect error:", err);
      setMentorError(err.response?.data?.message || 'Failed to update Mentor Connect settings.');
    } finally {
      setMentorSaving(false);
    }
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoMessage('Please select a valid image (JPEG/PNG)');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setPhotoMessage('Image file size should be less than 2MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target.result;
      setAvatarUrl(base64);
      localStorage.setItem('admin_avatar', base64);
      window.dispatchEvent(new Event('admin_avatar_updated'));
      setPhotoMessage('Photo updated successfully!');
      setTimeout(() => setPhotoMessage(''), 3500);
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    setAvatarUrl('none');
    localStorage.setItem('admin_avatar', 'none');
    window.dispatchEvent(new Event('admin_avatar_updated'));
    setPhotoMessage('Photo removed. Using clean initials avatar.');
    setTimeout(() => setPhotoMessage(''), 3500);
  };

  const handleResetDefault = () => {
    const defaultAvatar = 'https://randomuser.me/api/portraits/men/32.jpg';
    setAvatarUrl(defaultAvatar);
    localStorage.setItem('admin_avatar', defaultAvatar);
    window.dispatchEvent(new Event('admin_avatar_updated'));
    setPhotoMessage('Default executive avatar restored.');
    setTimeout(() => setPhotoMessage(''), 3500);
  };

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
              {/* Profile Avatar */}
              <div className="position-relative mb-3">
                {avatarUrl && avatarUrl !== 'none' ? (
                  <img 
                    src={avatarUrl} 
                    alt="Admin Avatar" 
                    width="100" 
                    height="100" 
                    className="rounded-circle shadow-sm" 
                    style={{ border: '3px solid #facc15', objectFit: 'cover', boxShadow: '0 4px 14px rgba(250, 204, 21, 0.25)' }}
                  />
                ) : (
                  <div 
                    className="rounded-circle shadow-sm d-inline-flex align-items-center justify-content-center fw-bold" 
                    style={{ width: '100px', height: '100px', backgroundColor: 'rgba(250, 204, 21, 0.15)', border: '3px solid #facc15', color: '#854d0e', fontSize: '32px' }}
                  >
                    {(adminUser?.name || 'AD').slice(0, 2).toUpperCase()}
                  </div>
                )}
                <span className="position-absolute bottom-0 end-0 bg-success border border-white border-2 rounded-circle p-2" title="Active Status"></span>
              </div>

              {/* Photo Upload / Toggle Controls */}
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handlePhotoUpload} 
                accept="image/*" 
                className="d-none" 
              />

              <div className="d-flex gap-1.5 flex-wrap justify-content-center mb-3">
                <button 
                  type="button" 
                  className="btn btn-sm rounded-pill px-2.5 py-1 fw-semibold d-inline-flex align-items-center gap-1 shadow-2xs"
                  style={{ fontSize: '11px', backgroundColor: 'rgba(250, 204, 21, 0.15)', color: '#854d0e', border: '1px solid #facc15' }}
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload or change administrator photo"
                >
                  <i className="bi bi-camera-fill"></i> Update Photo
                </button>
                {avatarUrl !== 'none' ? (
                  <button 
                    type="button" 
                    className="btn btn-sm btn-outline-secondary rounded-pill px-2.5 py-1 fw-semibold d-inline-flex align-items-center gap-1"
                    style={{ fontSize: '11px' }}
                    onClick={handleRemovePhoto}
                    title="Remove photo and use initials avatar"
                  >
                    <i className="bi bi-person-x"></i> Remove Photo
                  </button>
                ) : (
                  <button 
                    type="button" 
                    className="btn btn-sm btn-outline-secondary rounded-pill px-2.5 py-1 fw-semibold d-inline-flex align-items-center gap-1"
                    style={{ fontSize: '11px' }}
                    onClick={handleResetDefault}
                    title="Restore default portrait photo"
                  >
                    <i className="bi bi-arrow-counterclockwise"></i> Default Photo
                  </button>
                )}
              </div>

              {photoMessage && (
                <div className="alert alert-success py-1 px-3 small rounded-pill mb-3" style={{ fontSize: '11px' }}>
                  {photoMessage}
                </div>
              )}

              <h5 className="fw-bold text-dark mb-1">{adminUser?.name || 'Administrator'}</h5>
              <span className="badge rounded-pill px-3 py-1.5 mb-3 small fw-semibold uppercase tracking-wider" style={{ backgroundColor: 'rgba(250, 204, 21, 0.15)', color: '#854d0e', border: '1px solid #facc15' }}>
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

          {/* Mentor Connect Meeting Link Configuration Card */}
          <div className="card border-0 shadow-sm rounded-3 mt-4">
            <div className="card-body p-4">
              <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
                <div>
                  <h5 className="card-title fw-bold text-dark mb-1 d-flex align-items-center gap-2">
                    <i className="bi bi-camera-video-fill text-warning"></i>
                    Mentor Connect Configuration
                  </h5>
                  <p className="text-muted small mb-0">
                    Configure the live mentor session meeting link (Google Meet, Zoom, MS Teams, etc.) shown to students in the top navigation bar.
                  </p>
                </div>
                <span className="badge rounded-pill px-3 py-1.5 fw-semibold" style={{ backgroundColor: mentorActive ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)', color: mentorActive ? '#22c55e' : '#ef4444', border: `1px solid ${mentorActive ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}` }}>
                  <span className="rounded-circle me-1.5" style={{ width: '6px', height: '6px', backgroundColor: mentorActive ? '#22c55e' : '#ef4444', display: 'inline-block' }}></span>
                  {mentorActive ? 'Active Live Channel' : 'Channel Disabled'}
                </span>
              </div>

              {/* Success Alert */}
              {mentorSuccess && (
                <div className="alert alert-success shadow-sm mb-3 d-flex align-items-center gap-2" role="alert">
                  <i className="bi bi-check-circle-fill fs-5 text-success"></i>
                  <div>{mentorSuccess}</div>
                </div>
              )}

              {/* Error Alert */}
              {mentorError && (
                <div className="alert alert-danger shadow-sm mb-3 d-flex align-items-center gap-2" role="alert">
                  <i className="bi bi-exclamation-triangle-fill fs-5 text-danger"></i>
                  <div>{mentorError}</div>
                </div>
              )}

              <form onSubmit={handleSaveMentorSettings}>
                {/* Meeting Link URL */}
                <div className="mb-3">
                  <label className="form-label fw-semibold text-secondary small">Live Meeting Link URL *</label>
                  <div className="input-group">
                    <span className="input-group-text bg-light border-end-0 text-muted">
                      <i className="bi bi-link-45deg"></i>
                    </span>
                    <input 
                      type="url" 
                      className="form-control bg-light border-start-0 py-2 font-monospace" 
                      placeholder="https://meet.google.com/abc-defg-hij or Zoom link"
                      value={mentorLink}
                      onChange={(e) => setMentorLink(e.target.value)}
                      required
                    />
                    {mentorLink && (
                      <a 
                        href={mentorLink} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="btn btn-outline-secondary d-flex align-items-center gap-1"
                        title="Test meeting link in new tab"
                      >
                        <i className="bi bi-box-arrow-up-right"></i> Test
                      </a>
                    )}
                  </div>
                  <small className="text-muted d-block mt-1" style={{ fontSize: '11px' }}>
                    Students clicking <strong>"Mentor Connect"</strong> in the portal navbar will join this meeting link.
                  </small>
                </div>

                <div className="row g-3 mb-3">
                  {/* Session Title */}
                  <div className="col-md-7">
                    <label className="form-label fw-semibold text-secondary small">Session Display Title</label>
                    <input 
                      type="text" 
                      className="form-control bg-light py-2" 
                      placeholder="e.g. NextGen Daily 1-on-1 Mentor Connect"
                      value={mentorTitle}
                      onChange={(e) => setMentorTitle(e.target.value)}
                    />
                  </div>

                  {/* Schedule / Timing Note */}
                  <div className="col-md-5">
                    <label className="form-label fw-semibold text-secondary small">Session Timing Note</label>
                    <input 
                      type="text" 
                      className="form-control bg-light py-2" 
                      placeholder="e.g. Daily 6:00 PM – 8:00 PM IST"
                      value={mentorTiming}
                      onChange={(e) => setMentorTiming(e.target.value)}
                    />
                  </div>
                </div>

                {/* Active Switch & Save */}
                <div className="d-flex align-items-center justify-content-between pt-2 border-top">
                  <div className="form-check form-switch d-flex align-items-center gap-2 m-0">
                    <input 
                      className="form-check-input cursor-pointer" 
                      type="checkbox" 
                      role="switch" 
                      id="mentorActiveSwitch"
                      checked={mentorActive}
                      onChange={(e) => setMentorActive(e.target.checked)}
                      style={{ cursor: 'pointer' }}
                    />
                    <label className="form-check-label small fw-semibold text-dark cursor-pointer mb-0" htmlFor="mentorActiveSwitch">
                      Enable Mentor Connect in Portal
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-warning d-inline-flex align-items-center gap-2 px-4 py-2 shadow-sm rounded-pill fw-bold text-dark"
                    disabled={mentorSaving}
                    style={{ backgroundColor: '#facc15', borderColor: '#facc15' }}
                  >
                    {mentorSaving ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                        <span>Saving Link...</span>
                      </>
                    ) : (
                      <>
                        <i className="bi bi-check2-circle fs-5"></i>
                        <span>Save Mentor Link</span>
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
