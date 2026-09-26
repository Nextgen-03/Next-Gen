import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config';

const ModuleWebinars = () => {
  const { courseId, moduleId } = useParams();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Data State
  const [module, setModule] = useState(null);
  const [webinars, setWebinars] = useState([]);

  // Form State for Scheduling & Editing
  const [newWebinar, setNewWebinar] = useState({
    title: '',
    meeting_link: '',
    class_date: '',
    recording_link: '',
    ppt_link: ''
  });
  const [editingClassId, setEditingClassId] = useState(null);

  const handleStartEditClass = (lc) => {
    setEditingClassId(lc.id);
    let dateStr = '';
    if (lc.class_date) {
      const d = new Date(lc.class_date);
      if (!isNaN(d.getTime())) {
        // Format as YYYY-MM-DDTHH:mm for datetime-local input using local timezone
        const pad = (n) => String(n).padStart(2, '0');
        dateStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
      }
    }
    setNewWebinar({
      title: lc.title || '',
      meeting_link: lc.meeting_link || '',
      class_date: dateStr,
      recording_link: lc.recording_link || '',
      ppt_link: lc.ppt_link || ''
    });
  };

  const handleCancelEditClass = () => {
    setEditingClassId(null);
    setNewWebinar({ title: '', meeting_link: '', class_date: '', recording_link: '', ppt_link: '' });
  };

  // Wind-Up States
  const [windingUpId, setWindingUpId] = useState(null);
  const [recordingLink, setRecordingLink] = useState('');
  const [recordingFile, setRecordingFile] = useState(null);
  const [pptLink, setPptLink] = useState('');

  // Attendance Modal States
  const [showLogs, setShowLogs] = useState(false);
  const [logClassId, setLogClassId] = useState(null);
  const [logClassTitle, setLogClassTitle] = useState('');
  const [attendanceList, setAttendanceList] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [updatingLogUserId, setUpdatingLogUserId] = useState(null);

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

  const fetchModuleData = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/api/courses/${courseId}`);
      const allMods = res.data.all_modules || res.data.modules || [];
      let activeMod = allMods.find(m => m.id === parseInt(moduleId));
      if (!activeMod) {
        activeMod = (res.data.modules || []).flatMap(m => m.sub_modules || []).find(m => m.id === parseInt(moduleId));
      }
      if (activeMod) {
        setModule(activeMod);
        setWebinars(activeMod.live_classes || []);
      }
    } catch (err) {
      console.error(err);
      showMsg('Failed to load module webinars data', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModuleData();
  }, [courseId, moduleId]);

  const handleScheduleWebinar = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      let formattedDate = newWebinar.class_date;
      if (newWebinar.class_date) {
        const parsed = new Date(newWebinar.class_date);
        if (!isNaN(parsed.getTime())) {
          formattedDate = parsed.toISOString();
        }
      }

      if (editingClassId) {
        await axios.put(
          `${API_URL}/api/live-classes/${editingClassId}`,
          {
            title: newWebinar.title,
            meeting_link: newWebinar.meeting_link,
            class_date: formattedDate,
            recording_link: newWebinar.recording_link || null,
            ppt_link: newWebinar.ppt_link || null
          },
          getAuthHeaders()
        );
        showMsg('Webinar details updated successfully!');
        setEditingClassId(null);
      } else {
        await axios.post(
          `${API_URL}/api/courses/${courseId}/live-classes`,
          {
            title: newWebinar.title,
            meeting_link: newWebinar.meeting_link,
            class_date: formattedDate,
            module_id: parseInt(moduleId),
            recording_link: newWebinar.recording_link || null,
            status: newWebinar.recording_link ? 'completed' : 'upcoming',
            ppt_link: newWebinar.ppt_link || null
          },
          getAuthHeaders()
        );
        showMsg('Webinar scheduled successfully!');
      }
      setNewWebinar({ title: '', meeting_link: '', class_date: '', recording_link: '', ppt_link: '' });
      fetchModuleData();
    } catch (err) {
      console.error(err);
      showMsg('Failed to save webinar details', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleWindUpSubmit = async (classId) => {
    setLoading(true);
    const formData = new FormData();
    formData.append('status', 'completed');
    if (recordingLink) {
      formData.append('recording_link', recordingLink);
    }
    if (recordingFile) {
      formData.append('video', recordingFile);
    }
    if (pptLink) {
      formData.append('ppt_link', pptLink);
    }

    try {
      await axios.put(`${API_URL}/api/live-classes/${classId}`, formData, {
        headers: {
          ...getAuthHeaders().headers,
          'Content-Type': 'multipart/form-data'
        }
      });
      showMsg('Webinar wound up and marked completed!');
      setWindingUpId(null);
      setRecordingLink('');
      setRecordingFile(null);
      setPptLink('');
      fetchModuleData();
    } catch (err) {
      console.error(err);
      showMsg('Failed to complete webinar', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleDirectWindUp = async (lc) => {
    if (!window.confirm(`Mark webinar "${lc.title}" as completed?`)) return;
    setLoading(true);
    const formData = new FormData();
    formData.append('status', 'completed');
    const finalRecordingLink = lc.recording_link || lc.meeting_link;
    if (finalRecordingLink) {
      formData.append('recording_link', finalRecordingLink);
    }

    try {
      await axios.put(`${API_URL}/api/live-classes/${lc.id}`, formData, {
        headers: {
          ...getAuthHeaders().headers,
          'Content-Type': 'multipart/form-data'
        }
      });
      showMsg('Webinar wound up and marked completed!');
      fetchModuleData();
    } catch (err) {
      console.error(err);
      showMsg('Failed to complete webinar', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const fetchAttendanceLogs = async (classId, title) => {
    setLoadingLogs(true);
    setLogClassId(classId);
    setLogClassTitle(title);
    setShowLogs(true);
    try {
      const res = await axios.get(`${API_URL}/api/admin/attendance/${classId}`, getAuthHeaders());
      setAttendanceList(res.data || []);
    } catch (err) {
      console.error(err);
      showMsg('Failed to fetch attendance logs', 'danger');
    } finally {
      setLoadingLogs(false);
    }
  };

  const handleToggleLogAttendance = async (userId, newStatus) => {
    if (!logClassId) return;
    setUpdatingLogUserId(userId);
    try {
      await axios.post(
        `${API_URL}/api/admin/attendance/update`,
        {
          userId,
          classId: logClassId,
          status: newStatus
        },
        getAuthHeaders()
      );
      // Refresh list
      const res = await axios.get(`${API_URL}/api/admin/attendance/${logClassId}`, getAuthHeaders());
      setAttendanceList(res.data || []);
      showMsg(`Attendance updated to ${newStatus}`);
    } catch (err) {
      console.error(err);
      showMsg('Failed to update student attendance', 'danger');
    } finally {
      setUpdatingLogUserId(null);
    }
  };

  const handleDeleteClass = async (classId) => {
    if (!window.confirm('Delete this live class?')) return;
    setLoading(true);
    try {
      await axios.delete(`${API_URL}/api/live-classes/${classId}`, getAuthHeaders());
      showMsg('Live class deleted successfully!');
      fetchModuleData();
    } catch (err) {
      console.error(err);
      showMsg('Failed to delete live class', 'danger');
    } finally {
      setLoading(false);
    }
  };

  if (!module) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading Module Webinars...</span>
        </div>
        <p className="mt-2 text-muted small">Loading Module Webinars...</p>
      </div>
    );
  }

  return (
    <div>
      <Link to={`/course/${courseId}`} className="btn btn-sm btn-outline-secondary mb-4">
        <i className="bi bi-arrow-left me-1.5"></i>
        Back to Course Workspace
      </Link>

      <div className="border rounded-3 p-4 bg-white shadow-sm mb-4">
        <span className="badge bg-warning text-warning-emphasis rounded-pill mb-1.5 uppercase text-xs fw-semibold font-monospace tracking-wide">
          Module Webinars Manager
        </span>
        <h3 className="fw-bold mb-1 text-dark">{module.title}</h3>
        <p className="text-muted small mb-0">Schedule live streams, manage interactive webinars, complete lectures with class recordings, and download student logs.</p>
      </div>

      {message.text && (
        <div className={`alert alert-${message.type} alert-dismissible fade show mb-4`} role="alert">
          {message.text}
          <button type="button" className="btn-close" onClick={() => setMessage({ text: '', type: '' })}></button>
        </div>
      )}

      <div className="row g-4">
        {/* LEFT COLUMN: Webinars List */}
        <div className="col-lg-6">
          <div className="card border shadow-sm rounded-3 bg-white">
            <div className="card-header bg-transparent border-bottom py-3 px-4">
              <h6 className="fw-bold mb-0 text-dark">Scheduled Classes ({webinars.length})</h6>
            </div>
            <div className="card-body p-4" style={{ maxHeight: '600px', overflowY: 'auto' }}>
              {webinars.length === 0 ? (
                <div className="text-center py-5 text-muted small">
                  <i className="bi bi-camera-video-fill display-6 d-block mb-3 text-secondary"></i>
                  No webinars scheduled yet.
                </div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {webinars.map(lc => {
                    const classDate = new Date(lc.class_date);
                    const isUpcoming = classDate > new Date();
                    return (
                      <div key={lc.id} className="p-3 border rounded bg-white shadow-sm">
                        <div className="d-flex justify-content-between align-items-start mb-2.5">
                          <div className="text-truncate me-2">
                            <strong className="text-dark text-truncate d-block" style={{ fontSize: '0.84rem' }}>{lc.title}</strong>
                            <small className="text-muted d-block" style={{ fontSize: '0.72rem' }}>
                              <i className="bi bi-calendar-event text-primary me-1.5"></i>
                              {classDate.toLocaleString()}
                            </small>
                          </div>
                          <span className={`badge px-2 py-1 rounded-pill ${lc.status === 'completed' ? 'bg-success' : (isUpcoming ? 'bg-primary' : 'bg-warning text-dark')}`} style={{ fontSize: '9px' }}>
                            {lc.status === 'completed' ? 'Completed' : (isUpcoming ? 'Upcoming' : 'Ongoing')}
                          </span>
                        </div>

                        <div className="d-flex flex-wrap gap-2 align-items-center justify-content-between border-top pt-2">
                          <div className="d-flex gap-2">
                            <a href={lc.meeting_link} target="_blank" rel="noreferrer" className="btn btn-xs btn-light border py-1 px-2.5 rounded d-flex align-items-center gap-1 small text-dark" style={{ fontSize: '11px' }}>
                              <i className="bi bi-box-arrow-up-right text-primary"></i> Meeting Link
                            </a>
                            <button 
                              type="button" 
                              className="btn btn-xs btn-outline-info py-1 px-2.5 rounded d-flex align-items-center gap-1 fw-bold" 
                              style={{ fontSize: '11px' }}
                              onClick={() => fetchAttendanceLogs(lc.id, lc.title)}
                            >
                              <i className="bi bi-people-fill"></i> Log
                            </button>
                          </div>

                          <div className="d-flex gap-1.5 align-items-center">
                            <button 
                              type="button" 
                              className="btn btn-xs btn-outline-primary py-1 px-2.5 rounded d-flex align-items-center gap-1 fw-bold me-1"
                              style={{ fontSize: '11px' }}
                              onClick={() => handleStartEditClass(lc)}
                              title="Edit Class Details, Link, Date & Resources"
                            >
                              <i className="bi bi-pencil-square"></i> Edit
                            </button>
                            {lc.status !== 'completed' && (
                              <button 
                                type="button" 
                                className="btn btn-xs btn-success py-1 px-2.5 rounded d-flex align-items-center gap-1 text-white fw-bold"
                                style={{ fontSize: '11px' }}
                                onClick={() => handleDirectWindUp(lc)}
                              >
                                <i className="bi bi-flag-fill"></i> Wind Up
                              </button>
                            )}
                            <button 
                              type="button" 
                              className="btn btn-link text-danger p-0 border-0 fs-7 ms-2"
                              onClick={() => handleDeleteClass(lc.id)}
                              title="Delete Live Class"
                            >
                              <i className="bi bi-trash"></i>
                            </button>
                          </div>
                        </div>

                        {lc.status === 'completed' && lc.recording_link && (
                          <div className="mt-2.5 text-muted small p-2 rounded bg-light border border-success border-opacity-10 text-truncate" style={{ fontSize: '11px' }}>
                            <i className="bi bi-play-circle-fill text-success me-1.5"></i>Recording: 
                            <a href={lc.recording_link.startsWith('/') ? `${API_URL}${lc.recording_link}` : lc.recording_link} target="_blank" rel="noreferrer" className="text-decoration-none text-success fw-bold text-break ms-1">{lc.recording_link}</a>
                            <button 
                              className="btn btn-link text-secondary p-0 ms-2 text-decoration-none fw-bold" 
                              style={{ fontSize: '10px' }} 
                              onClick={() => {
                                setWindingUpId(lc.id);
                                setRecordingLink(lc.recording_link || '');
                                setPptLink(lc.ppt_link || '');
                              }}
                            >
                              Edit
                            </button>
                          </div>
                        )}

                        {windingUpId === lc.id && (
                          <div className="mt-3 bg-light p-3 rounded border text-start">
                            <label className="form-label small fw-bold text-dark mb-2">Update Recording Link & Resources:</label>
                            <div className="row g-2 mb-3">
                              <div className="col-md-6">
                                <label className="form-label small text-muted mb-1" style={{ fontSize: '10px' }}>Upload video file (MP4)</label>
                                <input 
                                  type="file" 
                                  className="form-control form-control-sm"
                                  accept="video/*"
                                  onChange={(e) => setRecordingFile(e.target.files[0])}
                                />
                              </div>
                              <div className="col-md-6">
                                <label className="form-label small text-muted mb-1" style={{ fontSize: '10px' }}>Or Paste external URL</label>
                                <input 
                                  type="url" 
                                  className="form-control form-control-sm"
                                  placeholder="Recording URL link..."
                                  value={recordingLink}
                                  onChange={(e) => setRecordingLink(e.target.value)}
                                />
                              </div>
                            </div>
                            <div className="mb-3">
                              <label className="form-label small text-muted mb-1" style={{ fontSize: '10px' }}>Google Sheets / Slides PPT Link (from Google sheets)</label>
                              <input 
                                type="url" 
                                className="form-control form-control-sm"
                                placeholder="https://docs.google.com/presentation/d/... (Slides/Sheets link)"
                                value={pptLink}
                                onChange={(e) => setPptLink(e.target.value)}
                              />
                            </div>
                            <div className="d-flex gap-2 justify-content-end">
                              <button type="button" className="btn btn-sm btn-success px-3 fw-bold" onClick={() => handleWindUpSubmit(lc.id)}>
                                Save & Complete
                              </button>
                              <button type="button" className="btn btn-sm btn-outline-secondary px-2" onClick={() => setWindingUpId(null)}>
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Schedule Form */}
        <div className="col-lg-6">
          <div className="card border shadow-sm rounded-3 bg-white mb-4">
            <div className="card-header bg-transparent border-bottom py-3 px-4 d-flex justify-content-between align-items-center">
              <h6 className="fw-bold mb-0 text-dark">
                {editingClassId ? '✏️ Edit Scheduled Webinar' : 'Schedule Webinar'}
              </h6>
              {editingClassId && (
                <button 
                  type="button" 
                  className="btn btn-xs btn-outline-secondary py-0.5 px-2 font-monospace" 
                  style={{ fontSize: '11px' }}
                  onClick={handleCancelEditClass}
                >
                  Cancel Edit
                </button>
              )}
            </div>
            <div className="card-body p-4">
              <form onSubmit={handleScheduleWebinar}>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-secondary">Class Topic/Title</label>
                  <input 
                    type="text" 
                    className="form-control form-control-sm"
                    required
                    placeholder="e.g. Q&A and Project Review Session"
                    value={newWebinar.title}
                    onChange={(e) => setNewWebinar({ ...newWebinar, title: e.target.value })}
                  />
                </div>
                <div className="row g-2 mb-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold text-secondary">Meeting Link (Google Meet / Zoom)</label>
                    <input 
                      type="url" 
                      className="form-control form-control-sm"
                      required
                      placeholder="https://meet.google.com/xyz"
                      value={newWebinar.meeting_link}
                      onChange={(e) => setNewWebinar({ ...newWebinar, meeting_link: e.target.value })}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold text-secondary">Class Date & Time</label>
                    <input 
                      type="datetime-local" 
                      className="form-control form-control-sm"
                      required
                      value={newWebinar.class_date}
                      onChange={(e) => setNewWebinar({ ...newWebinar, class_date: e.target.value })}
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label small fw-semibold text-secondary">Class Recording Link (Google Meet Record Link) <span className="text-muted">(Optional)</span></label>
                  <input 
                    type="url" 
                    className="form-control form-control-sm"
                    placeholder="https://drive.google.com/... (Google Meet recording link)"
                    value={newWebinar.recording_link || ''}
                    onChange={(e) => setNewWebinar({ ...newWebinar, recording_link: e.target.value })}
                  />
                  <div className="form-text text-muted" style={{ fontSize: '10px' }}>If added, this live class will automatically be marked completed and the recording will be shared with students.</div>
                </div>

                <div className="mb-3">
                  <label className="form-label small fw-semibold text-secondary">PPT Google Drive / Sheets Link <span className="text-muted">(Optional)</span></label>
                  <input 
                    type="url" 
                    className="form-control form-control-sm"
                    placeholder="e.g. https://docs.google.com/presentation/d/... (Slides/Sheets link)"
                    value={newWebinar.ppt_link || ''}
                    onChange={(e) => setNewWebinar({ ...newWebinar, ppt_link: e.target.value })}
                  />
                  <div className="form-text text-muted" style={{ fontSize: '10px' }}>PPT presentation resources link to share with students.</div>
                </div>

                <button type="submit" className={`btn btn-sm w-100 py-2 fw-bold ${editingClassId ? 'btn-warning' : 'btn-primary'}`} disabled={loading}>
                  {editingClassId ? 'Update Webinar Details' : 'Schedule Webinar class'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Attendance Log modal overlay */}
      {showLogs && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg rounded-3">
              <div className="modal-header bg-dark text-white border-0 py-3">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-people-fill text-warning me-2"></i>
                  Attendance Log: {logClassTitle}
                </h5>
                <button 
                  type="button" 
                  className="btn-close btn-close-white" 
                  onClick={() => setShowLogs(false)}
                />
              </div>
              <div className="modal-body p-4" style={{ maxHeight: '500px', overflowY: 'auto' }}>
                {loadingLogs ? (
                  <div className="text-center py-5">
                    <div className="spinner-border text-warning" role="status">
                      <span className="visually-hidden">Loading logs...</span>
                    </div>
                    <p className="mt-2 text-muted small">Loading attendance logs...</p>
                  </div>
                ) : attendanceList.length === 0 ? (
                  <div className="text-center py-5 text-muted">
                    <i className="bi bi-person-x-fill display-4 d-block mb-3 text-secondary"></i>
                    <h6>No students joined or enrolled yet.</h6>
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-hover align-middle border mb-0">
                      <thead className="table-light">
                        <tr className="small text-uppercase" style={{ fontSize: '11px' }}>
                          <th>Student</th>
                          <th className="text-center">Status</th>
                          <th>Joined At</th>
                          <th>Verified At</th>
                          <th className="text-end">Mark Attendance</th>
                        </tr>
                      </thead>
                      <tbody>
                        {attendanceList.map(record => {
                          const isPresent = record.status === 'present';
                          const isAbsent = record.status === 'absent';
                          const isJoined = record.status === 'joined';

                          return (
                            <tr key={record.user_id} className="small">
                              <td>
                                <div className="fw-bold text-dark">{record.name}</div>
                                <div className="text-muted" style={{ fontSize: '11px' }}>{record.email}</div>
                              </td>
                              <td className="text-center">
                                <span className={`badge px-2.5 py-1.5 rounded-pill ${
                                  isPresent ? 'bg-success' :
                                  isAbsent ? 'bg-danger' :
                                  isJoined ? 'bg-warning text-dark' : 'bg-secondary'
                                }`} style={{ fontSize: '10px' }}>
                                  {isPresent ? 'Present' : isAbsent ? 'Absent' : isJoined ? 'Joined (In Class)' : 'Not Joined'}
                                </span>
                              </td>
                              <td className="text-secondary font-monospace" style={{ fontSize: '11px' }}>
                                {record.joined_at ? new Date(record.joined_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                              </td>
                              <td className="text-secondary font-monospace" style={{ fontSize: '11px' }}>
                                {record.marked_at ? new Date(record.marked_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                              </td>
                              <td className="text-end">
                                <div className="d-inline-flex gap-1.5">
                                  <button
                                    className={`btn btn-xs py-0.5 px-2 fw-semibold rounded ${isPresent ? 'btn-success' : 'btn-outline-success'}`}
                                    style={{ fontSize: '10px' }}
                                    onClick={() => handleToggleLogAttendance(record.user_id, 'present')}
                                    disabled={updatingLogUserId === record.user_id}
                                    title="Mark Student Present"
                                  >
                                    <i className="bi bi-check"></i> Present
                                  </button>
                                  <button
                                    className={`btn btn-xs py-0.5 px-2 fw-semibold rounded ${isAbsent ? 'btn-danger' : 'btn-outline-danger'}`}
                                    style={{ fontSize: '10px' }}
                                    onClick={() => handleToggleLogAttendance(record.user_id, 'absent')}
                                    disabled={updatingLogUserId === record.user_id}
                                    title="Mark Student Absent"
                                  >
                                    <i className="bi bi-x"></i> Absent
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
              <div className="modal-footer border-top bg-light py-2 px-3 justify-content-end">
                <button 
                  type="button" 
                  className="btn btn-sm btn-secondary fw-bold px-4" 
                  onClick={() => setShowLogs(false)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ModuleWebinars;
