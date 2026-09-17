import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_URL } from '../config';

const Students = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Add Student Form State
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Student Attendance Modal State
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [attendanceStudent, setAttendanceStudent] = useState(null);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [loadingAttendance, setLoadingAttendance] = useState(false);
  const [attendanceError, setAttendanceError] = useState('');
  const [selectedDayRecord, setSelectedDayRecord] = useState(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const handleOpenAttendanceModal = async (student) => {
    setAttendanceStudent(student);
    setShowAttendanceModal(true);
    setLoadingAttendance(true);
    setAttendanceError('');
    setAttendanceRecords([]);
    setSelectedDayRecord(null);
    setCurrentMonth(new Date());
    try {
      const token = localStorage.getItem('admin_token');
      const res = await axios.get(`${API_URL}/api/admin/students/${student.id}/attendance`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAttendanceRecords(res.data || []);
    } catch (err) {
      console.error('Error fetching student attendance details:', err);
      setAttendanceError('Failed to load student attendance details.');
    } finally {
      setLoadingAttendance(false);
    }
  };

  // Fetch Students
  const fetchStudents = async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('admin_token');
      const res = await axios.get(`${API_URL}/api/admin/students`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStudents(res.data);
    } catch (err) {
      console.error('Error fetching students:', err);
      setError(err.response?.data?.message || 'Failed to load students. Make sure you are authenticated.');
    } finally {
      setLoading(false);
    }
  };

  // Fetch Courses
  const fetchCourses = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/courses`);
      setCourses(res.data);
    } catch (err) {
      console.error('Error fetching courses:', err);
    }
  };

  useEffect(() => {
    fetchStudents();
    fetchCourses();
  }, []);

  // Handle Form Submit
  const handleAddStudent = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!name || !email || !password) {
      setFormError('All fields are required.');
      return;
    }

    if (password.length < 6) {
      setFormError('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem('admin_token');
      const res = await axios.post(
        `${API_URL}/api/admin/students`,
        { 
          name, 
          email, 
          password, 
          course_id: selectedCourseId ? parseInt(selectedCourseId) : null 
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setFormSuccess('Student login access created successfully!');
      // Reset form
      setName('');
      setEmail('');
      setPassword('');
      setSelectedCourseId('');
      
      // Refresh list
      fetchStudents();

      // Close modal after delay
      setTimeout(() => {
        setShowModal(false);
        setFormSuccess('');
      }, 1500);

    } catch (err) {
      console.error('Error adding student:', err);
      setFormError(err.response?.data?.message || 'Failed to create student login access.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Delete Student
  const handleDeleteStudent = async (id, studentName) => {
    if (!window.confirm(`Are you sure you want to remove ${studentName}'s login access?`)) {
      return;
    }

    try {
      const token = localStorage.getItem('admin_token');
      await axios.delete(`${API_URL}/api/admin/students/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Update state directly
      setStudents(students.filter(student => student.id !== id));
    } catch (err) {
      console.error('Error deleting student:', err);
      alert(err.response?.data?.message || 'Failed to delete student.');
    }
  };

  // Filter students based on search query
  const filteredStudents = students.filter(student => 
    student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    student.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Calendar and stats logic inside modal
  const modalCompletedClasses = attendanceRecords.filter(
    (r) => r.class_status === 'completed' || new Date(r.class_date) < new Date()
  );
  
  const modalPresentCount = modalCompletedClasses.filter(
    (r) => r.attendance_status === 'present'
  ).length;

  const modalAbsentCount = modalCompletedClasses.length - modalPresentCount;
  
  const modalAttendanceRate = modalCompletedClasses.length > 0
    ? Math.round((modalPresentCount / modalCompletedClasses.length) * 100)
    : 100;

  const getModalMonthlyStats = () => {
    const monthlyData = {};

    modalCompletedClasses.forEach(record => {
      const date = new Date(record.class_date);
      const yearVal = date.getFullYear();
      const monthVal = date.getMonth();
      const key = `${yearVal}-${monthVal}`;

      if (!monthlyData[key]) {
        monthlyData[key] = {
          year: yearVal,
          month: monthVal,
          total: 0,
          attended: 0
        };
      }

      monthlyData[key].total++;
      if (record.attendance_status === 'present') {
        monthlyData[key].attended++;
      }
    });

    return Object.values(monthlyData).sort((a, b) => {
      if (a.year !== b.year) return b.year - a.year;
      return b.month - a.month;
    });
  };

  const modalMonthlyStatsList = getModalMonthlyStats();

  const mYear = currentMonth.getFullYear();
  const mMonth = currentMonth.getMonth();

  const mFirstDayIndex = new Date(mYear, mMonth, 1).getDay();
  const mTotalDays = new Date(mYear, mMonth + 1, 0).getDate();
  const mPrevMonthDaysCount = new Date(mYear, mMonth, 0).getDate();

  const mCells = [];
  for (let i = mFirstDayIndex - 1; i >= 0; i--) {
    mCells.push({
      date: new Date(mYear, mMonth - 1, mPrevMonthDaysCount - i),
      isCurrentMonth: false,
    });
  }
  for (let i = 1; i <= mTotalDays; i++) {
    mCells.push({
      date: new Date(mYear, mMonth, i),
      isCurrentMonth: true,
    });
  }
  const mGridRows = mCells.length > 35 ? 6 : 5;
  const mPaddingCellsNeeded = (mGridRows * 7) - mCells.length;
  for (let i = 1; i <= mPaddingCellsNeeded; i++) {
    mCells.push({
      date: new Date(mYear, mMonth + 1, i),
      isCurrentMonth: false,
    });
  }

  const mIsSameDay = (d1, d2) => {
    return d1.getFullYear() === d2.getFullYear() &&
           d1.getMonth() === d2.getMonth() &&
           d1.getDate() === d2.getDate();
  };

  const mGetRecordForDate = (date) => {
    return attendanceRecords.find(r => mIsSameDay(new Date(r.class_date), date));
  };

  const mGetStatusColor = (record) => {
    if (!record) return 'neutral';
    const classTime = new Date(record.class_date);
    const now = new Date();
    if (classTime > now && record.class_status !== 'completed') {
      return 'upcoming';
    }
    if (record.attendance_status === 'present') {
      return 'present';
    } else if (record.attendance_status === 'joined') {
      return 'joined';
    } else {
      return 'absent';
    }
  };

  return (
    <div className="pb-5">
      {/* Page Header */}
      <div className="d-flex justify-content-between flex-wrap flex-md-nowrap align-items-center pt-3 pb-2 mb-4 border-bottom">
        <div>
          <h1 className="h2 fw-bold text-dark mb-1">Students Directory</h1>
          <p className="text-muted small">Manage student login credentials and track their registration portal access.</p>
        </div>
        <button 
          onClick={() => setShowModal(true)} 
          className="btn btn-primary d-flex align-items-center gap-2 px-3 py-2 shadow-sm rounded-3"
        >
          <i className="bi bi-person-plus-fill"></i>
          <span>Create Student Access</span>
        </button>
      </div>

      {/* Stats Counter Row */}
      <div className="row g-4 mb-4">
        <div className="col-md-4 col-sm-6">
          <div className="card shadow-sm border-0 bg-white">
            <div className="card-body d-flex align-items-center gap-3 py-3.5">
              <div className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center" style={{ width: '48px', height: '48px', fontSize: '1.4rem' }}>
                <i className="bi bi-people-fill"></i>
              </div>
              <div>
                <h6 className="text-muted mb-0 small uppercase fw-bold tracking-wide">Total Registered Students</h6>
                <h3 className="mb-0 fw-bold text-dark">{students.length}</h3>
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
                  placeholder="Search students by name or email..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            <div className="col-auto">
              <button onClick={fetchStudents} className="btn btn-outline-secondary d-flex align-items-center gap-1.5 py-2 px-3">
                <i className="bi bi-arrow-clockwise"></i>
                Refresh List
              </button>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="alert alert-danger d-flex align-items-center gap-2 mb-4" role="alert">
              <i className="bi bi-exclamation-triangle-fill"></i>
              <div>{error}</div>
            </div>
          )}

          {/* Table Container */}
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary mb-3" role="status"></div>
              <p className="text-muted">Retrieving student accounts...</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="text-center py-5 border rounded-3 bg-light bg-opacity-50">
              <div className="text-muted mb-3" style={{ fontSize: '3rem' }}>
                <i className="bi bi-people"></i>
              </div>
              <h5>No Students Found</h5>
              <p className="text-muted small">
                {searchQuery ? 'Try adjusting your search query.' : 'Click "Create Student Access" above to register a student.'}
              </p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light text-secondary uppercase font-monospace" style={{ fontSize: '0.8rem' }}>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Email Address</th>
                    <th>Assigned Course</th>
                    <th>Attendance Rate</th>
                    <th>Global Rank</th>
                    <th>Created Date</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody className="text-dark">
                  {filteredStudents.map((student) => (
                    <tr key={student.id}>
                      <td className="fw-semibold text-muted">#{student.id}</td>
                      <td>
                        <div className="d-flex align-items-center gap-2.5">
                          <div className="bg-secondary bg-opacity-10 text-secondary rounded-circle d-flex align-items-center justify-content-center fw-bold" style={{ width: '32px', height: '32px', fontSize: '0.9rem' }}>
                            {student.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="fw-semibold text-dark">{student.name}</span>
                        </div>
                      </td>
                      <td className="text-muted">{student.email}</td>
                      <td>
                        {student.course_title ? (
                          <span className="badge bg-primary bg-opacity-10 text-primary px-2.5 py-1.5 fw-semibold text-wrap" style={{ maxWidth: '200px', display: 'inline-block' }}>
                            {student.course_title}
                          </span>
                        ) : (
                          <span className="badge bg-success bg-opacity-10 text-success px-2.5 py-1.5 fw-semibold">
                            General Access
                          </span>
                        )}
                      </td>
                      <td>
                        {student.course_id ? (
                          (() => {
                            const total = student.total_classes ? parseInt(student.total_classes) : 0;
                            const attended = student.attended_classes ? parseInt(student.attended_classes) : 0;
                            const rate = total > 0 ? Math.round((attended / total) * 100) : 0;
                            
                            return (
                              <div className="d-flex align-items-center gap-2">
                                <span className={`badge ${rate >= 75 ? 'bg-success' : rate >= 50 ? 'bg-warning text-dark' : 'bg-danger'} px-2 py-1 fw-bold`} style={{ fontSize: '0.78rem' }}>
                                  {rate}%
                                </span>
                                <span className="text-muted small">({attended}/{total})</span>
                                <button
                                  onClick={() => handleOpenAttendanceModal(student)}
                                  className="btn btn-sm btn-link text-primary p-0 border-0 fs-7 ms-1 text-decoration-none fw-bold"
                                >
                                  View Logs
                                </button>
                              </div>
                            );
                          })()
                        ) : (
                          <span className="badge bg-secondary bg-opacity-10 text-secondary px-2 py-1 fw-semibold">
                            No Classes
                          </span>
                        )}
                      </td>
                      <td>
                        <span className="badge bg-secondary bg-opacity-10 text-secondary px-2.5 py-1.5 fw-semibold">
                          Rank {student.rank || 1500}
                        </span>
                      </td>
                      <td className="text-muted small">
                        {new Date(student.created_at).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </td>
                      <td className="text-end">
                        <button 
                          onClick={() => handleDeleteStudent(student.id, student.name)} 
                          className="btn btn-sm btn-outline-danger border-0 rounded-circle"
                          title="Revoke Credentials Access"
                          style={{ width: '32px', height: '32px', padding: 0 }}
                        >
                          <i className="bi bi-trash3-fill"></i>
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

      {/* Create Student Access Custom Modal */}
      {showModal && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0, 0, 0, 0.5)', zIndex: 1050 }} tabIndex="-1" role="dialog">
          <div className="modal-dialog modal-dialog-centered" role="document">
            <div className="modal-content border-0 shadow-lg rounded-4">
              
              {/* Modal Header */}
              <div className="modal-header border-bottom-0 pb-0">
                <h5 className="modal-title fw-bold text-dark">Create Student Access</h5>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => {
                    setShowModal(false);
                    setFormError('');
                    setFormSuccess('');
                  }} 
                  aria-label="Close"
                ></button>
              </div>

              {/* Modal Body */}
              <div className="modal-body p-4">
                <p className="text-muted small mb-4">Register new student login credentials. The student will be able to log in to the main portal immediately using these details.</p>

                {formError && (
                  <div className="alert alert-danger d-flex align-items-center gap-2 py-2 px-3 rounded-3" role="alert">
                    <i className="bi bi-exclamation-triangle-fill fs-6"></i>
                    <div className="small fw-semibold">{formError}</div>
                  </div>
                )}

                {formSuccess && (
                  <div className="alert alert-success d-flex align-items-center gap-2 py-2 px-3 rounded-3" role="alert">
                    <i className="bi bi-check-circle-fill fs-6"></i>
                    <div className="small fw-semibold">{formSuccess}</div>
                  </div>
                )}

                <form onSubmit={handleAddStudent}>
                  
                  {/* Name field */}
                  <div className="mb-3">
                    <label className="form-label text-dark small fw-bold mb-1" htmlFor="student-name">Full Name</label>
                    <div className="input-group">
                      <span className="input-group-text bg-light text-muted">
                        <i className="bi bi-person"></i>
                      </span>
                      <input 
                        id="student-name"
                        type="text" 
                        className="form-control" 
                        placeholder="e.g. Rahul Sharma" 
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        disabled={submitting}
                      />
                    </div>
                  </div>

                  {/* Email field */}
                  <div className="mb-3">
                    <label className="form-label text-dark small fw-bold mb-1" htmlFor="student-email">Email Address</label>
                    <div className="input-group">
                      <span className="input-group-text bg-light text-muted">
                        <i className="bi bi-envelope"></i>
                      </span>
                      <input 
                        id="student-email"
                        type="email" 
                        className="form-control" 
                        placeholder="email@example.com" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        disabled={submitting}
                      />
                    </div>
                  </div>

                  {/* Password field */}
                  <div className="mb-4">
                    <label className="form-label text-dark small fw-bold mb-1" htmlFor="student-password">Password</label>
                    <div className="input-group">
                      <span className="input-group-text bg-light text-muted">
                        <i className="bi bi-key"></i>
                      </span>
                      <input 
                        id="student-password"
                        type="password" 
                        className="form-control" 
                        placeholder="Min 6 characters" 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        disabled={submitting}
                      />
                    </div>
                  </div>

                  {/* Course selection field */}
                  <div className="mb-4">
                    <label className="form-label text-dark small fw-bold mb-1" htmlFor="student-course">Course Track Enrollment</label>
                    <div className="input-group">
                      <span className="input-group-text bg-light text-muted">
                        <i className="bi bi-book"></i>
                      </span>
                      <select
                        id="student-course"
                        className="form-select"
                        value={selectedCourseId}
                        onChange={(e) => setSelectedCourseId(e.target.value)}
                        disabled={submitting}
                      >
                        <option value="">General Access (All Courses)</option>
                        {courses.map(c => (
                          <option key={c.id} value={c.id}>{c.title}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button 
                    type="submit" 
                    className="btn btn-primary w-100 py-2 fw-semibold d-flex align-items-center justify-content-center gap-2 rounded-3 shadow-sm"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                        <span>Saving Credentials...</span>
                      </>
                    ) : (
                      <>
                        <i className="bi bi-shield-check"></i>
                        <span>Register & Generate Access</span>
                      </>
                    )}
                  </button>
                </form>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* Student Attendance Detail Modal */}
      {showAttendanceModal && attendanceStudent && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0, 0, 0, 0.5)', zIndex: 1050 }} tabIndex="-1" role="dialog">
          <div className="modal-dialog modal-xl modal-dialog-centered" role="document">
            <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
              
              {/* Modal Header */}
              <div className="modal-header bg-light border-bottom-0 py-3">
                <div>
                  <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2">
                    <i className="bi bi-calendar-check text-primary"></i> Attendance Report: {attendanceStudent.name}
                  </h5>
                  <p className="text-muted mb-0 small">{attendanceStudent.email} &bull; {attendanceStudent.course_title || 'General Access'}</p>
                </div>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => {
                    setShowAttendanceModal(false);
                    setAttendanceRecords([]);
                    setSelectedDayRecord(null);
                  }} 
                  aria-label="Close"
                ></button>
              </div>

              {/* Modal Body */}
              <div className="modal-body p-4" style={{ maxHeight: '75vh', overflowY: 'auto' }}>
                {loadingAttendance ? (
                  <div className="text-center py-5">
                    <div className="spinner-border text-primary mb-3" role="status"></div>
                    <p className="text-muted">Loading attendance data...</p>
                  </div>
                ) : attendanceError ? (
                  <div className="alert alert-danger" role="alert">
                    <i className="bi bi-exclamation-triangle-fill me-2"></i>{attendanceError}
                  </div>
                ) : (
                  <>
                    {/* Stats Dashboard */}
                    <div className="row g-3 mb-4">
                      {/* Attendance Rate */}
                      <div className="col-md-3 col-sm-6">
                        <div className="card border p-3 rounded-3 h-100 bg-white shadow-none">
                          <div className="d-flex align-items-center justify-content-between">
                            <div>
                              <span className="text-muted fw-bold small text-uppercase">Attendance Rate</span>
                              <h4 className="fw-bold mb-0 mt-1" style={{ color: modalAttendanceRate >= 75 ? '#10b981' : '#ef4444' }}>
                                {modalAttendanceRate}%
                              </h4>
                              <span className="text-muted small">Target: 75%</span>
                            </div>
                            <div style={{ width: '44px', height: '44px' }}>
                              <svg width="44" height="44" viewBox="0 0 40 40">
                                <circle cx="20" cy="20" r="16" fill="transparent" stroke="rgba(0,0,0,0.05)" strokeWidth="3" />
                                <circle
                                  cx="20"
                                  cy="20"
                                  r="16"
                                  fill="transparent"
                                  stroke={modalAttendanceRate >= 75 ? '#10b981' : '#ef4444'}
                                  strokeWidth="3"
                                  strokeDasharray="100.53"
                                  strokeDashoffset={100.53 - (100.53 * Math.min(modalAttendanceRate, 100)) / 100}
                                  style={{ transform: 'rotate(-90deg)', transformOrigin: '50% 50%', transition: 'stroke-dashoffset 0.35s' }}
                                  strokeLinecap="round"
                                />
                              </svg>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {/* Attended */}
                      <div className="col-md-3 col-sm-6">
                        <div className="card border p-3 rounded-3 h-100 bg-white shadow-none d-flex flex-row align-items-center justify-content-between">
                          <div>
                            <span className="text-muted fw-bold small text-uppercase">Classes Attended</span>
                            <h4 className="fw-bold mb-0 mt-1 text-success">{modalPresentCount}</h4>
                            <span className="text-muted small">Checked in present</span>
                          </div>
                          <div className="bg-success bg-opacity-10 text-success rounded-circle p-2 d-flex align-items-center justify-content-center" style={{ width: '36px', height: '36px' }}>
                            <i className="bi bi-patch-check-fill fs-5"></i>
                          </div>
                        </div>
                      </div>

                      {/* Missed */}
                      <div className="col-md-3 col-sm-6">
                        <div className="card border p-3 rounded-3 h-100 bg-white shadow-none d-flex flex-row align-items-center justify-content-between">
                          <div>
                            <span className="text-muted fw-bold small text-uppercase">Classes Missed</span>
                            <h4 className="fw-bold mb-0 mt-1 text-danger">{modalAbsentCount}</h4>
                            <span className="text-muted small">Marked absent</span>
                          </div>
                          <div className="bg-danger bg-opacity-10 text-danger rounded-circle p-2 d-flex align-items-center justify-content-center" style={{ width: '36px', height: '36px' }}>
                            <i className="bi bi-x-circle-fill fs-5"></i>
                          </div>
                        </div>
                      </div>

                      {/* Total */}
                      <div className="col-md-3 col-sm-6">
                        <div className="card border p-3 rounded-3 h-100 bg-white shadow-none d-flex flex-row align-items-center justify-content-between">
                          <div>
                            <span className="text-muted fw-bold small text-uppercase">Total Classes</span>
                            <h4 className="fw-bold mb-0 mt-1 text-primary">{modalCompletedClasses.length}</h4>
                            <span className="text-muted small">Past classes so far</span>
                          </div>
                          <div className="bg-primary bg-opacity-10 text-primary rounded-circle p-2 d-flex align-items-center justify-content-center" style={{ width: '36px', height: '36px' }}>
                            <i className="bi bi-collection-play-fill fs-5"></i>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Main Layout Grid */}
                    <div className="row g-3">
                      {/* Left Side: Calendar Grid */}
                      <div className="col-lg-8">
                        <div className="card border rounded-3 bg-white shadow-none p-3">
                          <div className="d-flex justify-content-between align-items-center mb-3">
                            <h6 className="fw-bold text-dark mb-0 fs-6">
                              {currentMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                            </h6>
                            <div className="d-flex gap-1.5">
                              <button onClick={() => setCurrentMonth(new Date(mYear, mMonth - 1, 1))} className="btn btn-outline-secondary btn-sm rounded-circle py-0 px-2" style={{ fontSize: '0.75rem' }}>
                                <i className="bi bi-chevron-left"></i>
                              </button>
                              <button onClick={() => setCurrentMonth(new Date(mYear, mMonth + 1, 1))} className="btn btn-outline-secondary btn-sm rounded-circle py-0 px-2" style={{ fontSize: '0.75rem' }}>
                                <i className="bi bi-chevron-right"></i>
                              </button>
                            </div>
                          </div>

                          {/* CSS grid for Calendar */}
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
                            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                              <div key={day} className="text-center text-muted font-monospace uppercase small fw-bold mb-1" style={{ fontSize: '0.7rem' }}>
                                {day}
                              </div>
                            ))}

                            {mCells.map((cell, idx) => {
                              const record = mGetRecordForDate(cell.date);
                              const status = mGetStatusColor(record);
                              const isSelected = selectedDayRecord && mIsSameDay(selectedDayRecord.noClass ? selectedDayRecord.date : new Date(selectedDayRecord.class_date), cell.date);
                              
                              let cellBg = '';
                              let textColor = 'text-dark';
                              let dotColor = '';

                              if (status === 'present') {
                                cellBg = 'rgba(16, 185, 129, 0.08)';
                                textColor = 'text-success';
                                dotColor = '#10b981';
                              } else if (status === 'absent') {
                                cellBg = 'rgba(239, 68, 68, 0.06)';
                                textColor = 'text-danger';
                                dotColor = '#ef4444';
                              } else if (status === 'joined') {
                                cellBg = 'rgba(245, 158, 11, 0.08)';
                                textColor = 'text-warning';
                                dotColor = '#f59e0b';
                              } else if (status === 'upcoming') {
                                cellBg = 'rgba(59, 130, 246, 0.06)';
                                textColor = 'text-primary';
                                dotColor = '#3b82f6';
                              }

                              return (
                                <div 
                                  key={idx}
                                  onClick={() => setSelectedDayRecord(record ? record : { noClass: true, date: cell.date })}
                                  className={`p-2 text-center rounded-2 ${cell.isCurrentMonth ? '' : 'opacity-25'}`}
                                  style={{ 
                                    cursor: 'pointer', 
                                    background: cellBg || 'rgba(0,0,0,0.02)',
                                    border: isSelected ? '1.5px solid #3b82f6' : '1px solid transparent',
                                    aspectRatio: '1'
                                  }}
                                >
                                  <div className={`fw-bold ${textColor}`} style={{ fontSize: '0.8rem' }}>{cell.date.getDate()}</div>
                                  {dotColor && (
                                    <div className="mx-auto rounded-circle" style={{ width: '4px', height: '4px', background: dotColor, marginTop: '2px' }} />
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* Calendar Legend */}
                          <div className="d-flex flex-wrap gap-3 mt-3 fw-semibold text-secondary bg-light p-2.5 rounded-3" style={{ fontSize: '0.72rem' }}>
                            <span className="d-flex align-items-center">
                              <span className="badge bg-success rounded-circle me-1.5" style={{ width: '8px', height: '8px', padding: 0 }} /> Present
                            </span>
                            <span className="d-flex align-items-center">
                              <span className="badge bg-danger rounded-circle me-1.5" style={{ width: '8px', height: '8px', padding: 0 }} /> Absent / Missed
                            </span>
                            <span className="d-flex align-items-center">
                              <span className="badge bg-warning rounded-circle me-1.5" style={{ width: '8px', height: '8px', padding: 0 }} /> Joined / Active
                            </span>
                            <span className="d-flex align-items-center">
                              <span className="badge bg-primary rounded-circle me-1.5" style={{ width: '8px', height: '8px', padding: 0 }} /> Upcoming
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right Side: Selected Day Drawer and Monthly Summary */}
                      <div className="col-lg-4 d-flex flex-column gap-3">
                        {/* Day Info Card */}
                        <div className="card border rounded-3 bg-white shadow-none p-3 d-flex flex-column justify-content-between" style={{ minHeight: '170px', fontSize: '0.8rem' }}>
                          {selectedDayRecord ? (
                            selectedDayRecord.noClass ? (
                              <div className="text-center my-auto py-2">
                                <i className="bi bi-calendar-x text-muted fs-4 mb-1 d-block"></i>
                                <h6 className="fw-bold text-dark mb-0.5 small">No Classes Scheduled</h6>
                                <p className="text-muted mb-0 small">
                                  {selectedDayRecord.date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
                                </p>
                              </div>
                            ) : (
                              <div>
                                <div className="d-flex align-items-center justify-content-between mb-2">
                                  <span className="badge bg-secondary-subtle text-secondary fw-bold" style={{ fontSize: '9px' }}>Class Info</span>
                                  {(() => {
                                    const status = mGetStatusColor(selectedDayRecord);
                                    if (status === 'present') {
                                      return <span className="badge bg-success rounded-pill px-2 py-0.5 text-white fw-bold" style={{ fontSize: '9px' }}>Present</span>;
                                    } else if (status === 'joined') {
                                      return <span className="badge bg-warning rounded-pill px-2 py-0.5 text-dark fw-bold" style={{ fontSize: '9px' }}>Joined</span>;
                                    } else if (status === 'upcoming') {
                                      return <span className="badge bg-primary rounded-pill px-2 py-0.5 text-white fw-bold" style={{ fontSize: '9px' }}>Upcoming</span>;
                                    } else {
                                      return <span className="badge bg-danger rounded-pill px-2 py-0.5 text-white fw-bold" style={{ fontSize: '9px' }}>Absent</span>;
                                    }
                                  })()}
                                </div>
                                <h6 className="fw-bold text-dark mb-1.5 fs-7">{selectedDayRecord.class_title}</h6>
                                <div className="text-secondary small">
                                  <p className="mb-1">
                                    <i className="bi bi-calendar-event me-1.5 text-primary"></i>
                                    {new Date(selectedDayRecord.class_date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                                  </p>
                                  <p className="mb-1">
                                    <i className="bi bi-clock me-1.5 text-primary"></i>
                                    {new Date(selectedDayRecord.class_date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                                  </p>
                                  
                                  {selectedDayRecord.joined_at ? (
                                    <p className="mb-1">
                                      <i className="bi bi-box-arrow-in-right me-1.5 text-success"></i>
                                      Joined: {new Date(selectedDayRecord.joined_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                  ) : (
                                    new Date(selectedDayRecord.class_date) < new Date() && (
                                      <p className="mb-1 text-danger">
                                        <i className="bi bi-x-circle me-1.5"></i>
                                        Did not join stream
                                      </p>
                                    )
                                  )}

                                  {selectedDayRecord.marked_at ? (
                                    <p className="mb-1">
                                      <i className="bi bi-check-circle me-1.5 text-success"></i>
                                      Checked Present: {new Date(selectedDayRecord.marked_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                  ) : (
                                    selectedDayRecord.joined_at && new Date(selectedDayRecord.class_date) < new Date() && (
                                      <p className="mb-1 text-danger">
                                        <i className="bi bi-exclamation-circle me-1.5"></i>
                                        Missed check-in window
                                      </p>
                                    )
                                  )}
                                </div>
                              </div>
                            )
                          ) : (
                            <div className="text-center my-auto py-3">
                              <i className="bi bi-info-circle text-muted fs-4 mb-1 d-block"></i>
                              <h6 className="fw-bold text-dark mb-0.5 small">Select a Date</h6>
                              <p className="text-muted mb-0 small">Click on a date containing a class dot indicator.</p>
                            </div>
                          )}
                        </div>

                        {/* Monthly Summary progress bars */}
                        <div className="card border rounded-3 bg-white shadow-none p-3">
                          <h6 className="fw-bold text-dark mb-3 d-flex align-items-center gap-1.5 small">
                            <i className="bi bi-bar-chart-line-fill text-primary"></i> Monthly Summary
                          </h6>
                          {modalMonthlyStatsList.length === 0 ? (
                            <p className="text-muted small mb-0">No past monthly data available.</p>
                          ) : (
                            <div className="d-flex flex-column gap-2.5">
                              {modalMonthlyStatsList.map(stat => {
                                const rate = stat.total > 0 ? Math.round((stat.attended / stat.total) * 100) : 100;
                                const monthName = new Date(stat.year, stat.month, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
                                return (
                                  <div key={`${stat.year}-${stat.month}`}>
                                    <div className="d-flex justify-content-between text-secondary mb-1" style={{ fontSize: '0.72rem' }}>
                                      <span className="fw-semibold text-dark">{monthName}</span>
                                      <span>{rate}% ({stat.attended}/{stat.total})</span>
                                    </div>
                                    <div className="progress" style={{ height: '5px' }}>
                                      <div
                                        className={`progress-bar rounded-pill ${rate >= 75 ? 'bg-success' : 'bg-danger'}`}
                                        role="progressbar"
                                        style={{ width: `${rate}%` }}
                                        aria-valuenow={rate}
                                        aria-valuemin="0"
                                        aria-valuemax="100"
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Timeline History List */}
                    <div className="card border rounded-3 bg-white shadow-none p-3 mt-4">
                      <h6 className="fw-bold text-dark mb-3 small"><i className="bi bi-list-task text-primary me-1.5"></i>Class Attendance Logs</h6>
                      <div className="table-responsive">
                        <table className="table table-hover align-middle border-0 mb-0 small">
                          <thead className="table-light">
                            <tr>
                              <th>Class Title</th>
                              <th>Scheduled Date & Time</th>
                              <th>Status</th>
                              <th>Recording</th>
                            </tr>
                          </thead>
                          <tbody>
                            {attendanceRecords.length === 0 ? (
                              <tr>
                                <td colSpan="4" className="text-center py-3 text-muted">No scheduled classes found.</td>
                              </tr>
                            ) : (
                              attendanceRecords.map((record) => {
                                const status = mGetStatusColor(record);
                                return (
                                  <tr key={record.class_id}>
                                    <td className="fw-semibold text-dark">{record.class_title}</td>
                                    <td className="text-secondary" style={{ fontSize: '0.75rem' }}>
                                      {new Date(record.class_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} at {new Date(record.class_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </td>
                                    <td>
                                      <span className={`badge rounded-pill px-2 py-0.5 fw-bold ${
                                        status === 'present' ? 'bg-success' :
                                        status === 'joined' ? 'bg-warning text-dark' : 'bg-danger'
                                      }`} style={{ fontSize: '10px' }}>
                                        {status.toUpperCase()}
                                      </span>
                                    </td>
                                    <td>
                                      {record.recording_link ? (
                                        <a href={record.recording_link} target="_blank" rel="noreferrer" className="btn btn-xs btn-outline-primary py-0.5 px-2 rounded-pill small" style={{ fontSize: '10px' }}>
                                          Watch
                                        </a>
                                      ) : '-'}
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )}
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Students;
