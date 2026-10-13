import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_URL } from '../config';

const Students = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [feeFilter, setFeeFilter] = useState('all');
  const [togglingStudentId, setTogglingStudentId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  // Add Student Modal State
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Edit Student Modal State
  const [showEditModal, setShowEditModal] = useState(false);
  const [editStudentId, setEditStudentId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [editCourseId, setEditCourseId] = useState('');
  const [editIsPaused, setEditIsPaused] = useState(false);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState('');
  const [editSuccess, setEditSuccess] = useState('');

  // Student Attendance Modal State
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [attendanceStudent, setAttendanceStudent] = useState(null);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [loadingAttendance, setLoadingAttendance] = useState(false);
  const [attendanceError, setAttendanceError] = useState('');
  const [selectedDayRecord, setSelectedDayRecord] = useState(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [updatingAttendanceId, setUpdatingAttendanceId] = useState(null);

  const getAuthHeaders = () => {
    const token = localStorage.getItem('admin_token');
    return {
      headers: {
        Authorization: `Bearer ${token}`
      }
    };
  };

  // Fetch Students
  const fetchStudents = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`${API_URL}/api/admin/students`, getAuthHeaders());
      setStudents(res.data || []);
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
      setCourses(res.data || []);
    } catch (err) {
      console.error('Error fetching courses:', err);
    }
  };

  useEffect(() => {
    fetchStudents();
    fetchCourses();
  }, []);

  // Handle Add Student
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
      await axios.post(
        `${API_URL}/api/admin/students`,
        { 
          name, 
          email, 
          password, 
          course_id: selectedCourseId ? parseInt(selectedCourseId) : null 
        },
        getAuthHeaders()
      );

      setFormSuccess('Student login access created successfully!');
      setName('');
      setEmail('');
      setPassword('');
      setSelectedCourseId('');
      fetchStudents();

      setTimeout(() => {
        setShowModal(false);
        setFormSuccess('');
      }, 1200);

    } catch (err) {
      console.error('Error adding student:', err);
      setFormError(err.response?.data?.message || 'Failed to create student login access.');
    } finally {
      setSubmitting(false);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (student) => {
    setEditStudentId(student.id);
    setEditName(student.name || '');
    setEditEmail(student.email || '');
    setEditPassword('');
    setEditCourseId(student.course_id ? String(student.course_id) : '');
    setEditIsPaused(Boolean(student.is_paused));
    setEditError('');
    setEditSuccess('');
    setShowEditModal(true);
  };

  // Handle Update Student
  const handleUpdateStudent = async (e) => {
    e.preventDefault();
    setEditError('');
    setEditSuccess('');

    if (!editName || !editEmail) {
      setEditError('Name and email are required.');
      return;
    }

    if (editPassword && editPassword.length < 6) {
      setEditError('New password must be at least 6 characters.');
      return;
    }

    setEditSubmitting(true);
    try {
      await axios.put(
        `${API_URL}/api/admin/students/${editStudentId}`,
        {
          name: editName,
          email: editEmail,
          password: editPassword || undefined,
          course_id: editCourseId ? parseInt(editCourseId) : null,
          is_paused: editIsPaused,
          fee_status: editIsPaused ? 'unpaid' : 'paid'
        },
        getAuthHeaders()
      );

      setEditSuccess('Student details updated successfully!');
      fetchStudents();

      setTimeout(() => {
        setShowEditModal(false);
        setEditSuccess('');
      }, 1200);
    } catch (err) {
      console.error('Error updating student:', err);
      setEditError(err.response?.data?.message || 'Failed to update student details.');
    } finally {
      setEditSubmitting(false);
    }
  };

  // Quick Toggle Student Fee / Access Status (Pause/Resume)
  const handleTogglePause = async (student) => {
    const nextPaused = !student.is_paused;
    setTogglingStudentId(student.id);

    // Optimistically update state
    setStudents(prev => prev.map(s => 
      s.id === student.id 
        ? { ...s, is_paused: nextPaused, fee_status: nextPaused ? 'unpaid' : 'paid' } 
        : s
    ));

    try {
      await axios.patch(
        `${API_URL}/api/admin/students/${student.id}/status`,
        {
          is_paused: nextPaused,
          fee_status: nextPaused ? 'unpaid' : 'paid'
        },
        getAuthHeaders()
      );
    } catch (err) {
      console.error('Error toggling student fee access:', err);
      // Rollback on failure
      setStudents(prev => prev.map(s => 
        s.id === student.id 
          ? { ...s, is_paused: student.is_paused, fee_status: student.fee_status } 
          : s
      ));
      alert(err.response?.data?.message || 'Failed to update student portal access status.');
    } finally {
      setTogglingStudentId(null);
    }
  };

  // Handle Delete Student
  const handleDeleteStudent = async (id, studentName) => {
    if (!window.confirm(`Are you sure you want to remove ${studentName}'s login access?`)) {
      return;
    }

    try {
      await axios.delete(`${API_URL}/api/admin/students/${id}`, getAuthHeaders());
      setStudents(prev => prev.filter(s => s.id !== id));
    } catch (err) {
      console.error('Error deleting student:', err);
      alert(err.response?.data?.message || 'Failed to delete student.');
    }
  };

  // Attendance Modal Open
  const handleOpenAttendanceModal = async (student) => {
    setAttendanceStudent(student);
    setShowAttendanceModal(true);
    setLoadingAttendance(true);
    setAttendanceError('');
    setAttendanceRecords([]);
    setSelectedDayRecord(null);
    setCurrentMonth(new Date());
    try {
      const res = await axios.get(`${API_URL}/api/admin/students/${student.id}/attendance`, getAuthHeaders());
      setAttendanceRecords(res.data || []);
    } catch (err) {
      console.error('Error fetching student attendance details:', err);
      setAttendanceError('Failed to load student attendance details.');
    } finally {
      setLoadingAttendance(false);
    }
  };

  // Quick Toggle Attendance Status
  const handleToggleAttendance = async (classId, newStatus) => {
    if (!attendanceStudent) return;
    setUpdatingAttendanceId(classId);
    try {
      await axios.post(
        `${API_URL}/api/admin/attendance/update`,
        {
          userId: attendanceStudent.id,
          classId: classId,
          status: newStatus
        },
        getAuthHeaders()
      );

      // Refresh records inside modal
      const res = await axios.get(`${API_URL}/api/admin/students/${attendanceStudent.id}/attendance`, getAuthHeaders());
      setAttendanceRecords(res.data || []);
      
      // Also update selected day record if open
      if (selectedDayRecord && selectedDayRecord.class_id === classId) {
        setSelectedDayRecord(prev => ({
          ...prev,
          attendance_status: newStatus,
          marked_at: newStatus === 'present' ? new Date().toISOString() : prev.marked_at
        }));
      }

      // Refresh main students list in background
      fetchStudents();
    } catch (err) {
      console.error('Error updating attendance status:', err);
      alert('Failed to update attendance status.');
    } finally {
      setUpdatingAttendanceId(null);
    }
  };

  // Filter students based on search query, course filter & fee filter
  const filteredStudents = students.filter(student => {
    const matchesQuery = 
      student.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(student.id).includes(searchQuery);

    const matchesCourse = 
      courseFilter === 'all' ||
      (courseFilter === 'none' && !student.course_id) ||
      String(student.course_id) === courseFilter;

    const matchesFee = 
      feeFilter === 'all' ||
      (feeFilter === 'active' && !student.is_paused) ||
      (feeFilter === 'paused' && student.is_paused);

    return matchesQuery && matchesCourse && matchesFee;
  });

  // Pagination logic (10 students per page)
  const pageSize = 10;
  const totalPages = Math.ceil(filteredStudents.length / pageSize) || 1;

  // Reset page when search or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, courseFilter, feeFilter]);

  // Adjust page if current page exceeds total pages
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const startIndex = (currentPage - 1) * pageSize;
  const paginatedStudents = filteredStudents.slice(startIndex, startIndex + pageSize);

  const getPageNumbers = () => {
    const pages = [];
    const maxButtons = 5;
    if (totalPages <= maxButtons) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      let start = Math.max(1, currentPage - 2);
      let end = Math.min(totalPages, start + maxButtons - 1);
      if (end - start < maxButtons - 1) {
        start = Math.max(1, end - maxButtons + 1);
      }
      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
    }
    return pages;
  };

  // Avatar colors
  const getAvatarGradient = (name = '') => {
    const gradients = [
      'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
      'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
      'linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)',
      'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
      'linear-gradient(135deg, #ec4899 0%, #db2777 100%)',
      'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return gradients[Math.abs(hash) % gradients.length];
  };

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

  // Global summary metrics
  const totalEnrolledStudents = students.filter(s => s.course_id).length;
  const totalGeneralStudents = students.filter(s => !s.course_id).length;

  return (
    <div className="container-fluid px-4 py-4" style={{ maxWidth: '1400px' }}>
      {/* Top Banner / Header */}
      <div className="d-flex justify-content-between flex-wrap align-items-center mb-4 gap-3">
        <div>
          <h2 className="fw-bold text-dark mb-1 d-flex align-items-center gap-2">
            <i className="bi bi-people-fill text-primary"></i>
            Students Directory
          </h2>
          <p className="text-muted small mb-0">
            Manage student accounts, assign course tracks, edit credentials, and track live class attendance.
          </p>
        </div>
        <button 
          onClick={() => setShowModal(true)} 
          className="btn btn-primary d-flex align-items-center gap-2 px-3 py-2 shadow-sm rounded-3 fw-semibold"
        >
          <i className="bi bi-person-plus-fill fs-6"></i>
          <span>Create Student Access</span>
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="row g-3 mb-4">
        <div className="col-lg-3 col-sm-6">
          <div className="card border-0 shadow-sm rounded-3 bg-white p-3 h-100">
            <div className="d-flex align-items-center gap-3">
              <div className="rounded-3 p-3 bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center" style={{ width: '48px', height: '48px' }}>
                <i className="bi bi-people fs-4"></i>
              </div>
              <div>
                <span className="text-muted small fw-semibold text-uppercase tracking-wide">Total Students</span>
                <h3 className="fw-bold text-dark mb-0 mt-0.5">{students.length}</h3>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-3 col-sm-6">
          <div className="card border-0 shadow-sm rounded-3 bg-white p-3 h-100">
            <div className="d-flex align-items-center gap-3">
              <div className="rounded-3 p-3 bg-info bg-opacity-10 text-info d-flex align-items-center justify-content-center" style={{ width: '48px', height: '48px' }}>
                <i className="bi bi-mortarboard fs-4"></i>
              </div>
              <div>
                <span className="text-muted small fw-semibold text-uppercase tracking-wide">Course Enrolled</span>
                <h3 className="fw-bold text-dark mb-0 mt-0.5">{totalEnrolledStudents}</h3>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-3 col-sm-6">
          <div className="card border-0 shadow-sm rounded-3 bg-white p-3 h-100">
            <div className="d-flex align-items-center gap-3">
              <div className="rounded-3 p-3 bg-success bg-opacity-10 text-success d-flex align-items-center justify-content-center" style={{ width: '48px', height: '48px' }}>
                <i className="bi bi-check-circle fs-4"></i>
              </div>
              <div>
                <span className="text-muted small fw-semibold text-uppercase tracking-wide">Active (Paid)</span>
                <h3 className="fw-bold text-dark mb-0 mt-0.5">{students.filter(s => !s.is_paused).length}</h3>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-3 col-sm-6">
          <div className="card border-0 shadow-sm rounded-3 bg-white p-3 h-100">
            <div className="d-flex align-items-center gap-3">
              <div className="rounded-3 p-3 bg-warning bg-opacity-10 text-warning d-flex align-items-center justify-content-center" style={{ width: '48px', height: '48px' }}>
                <i className="bi bi-pause-circle fs-4"></i>
              </div>
              <div>
                <span className="text-muted small fw-semibold text-uppercase tracking-wide">Paused (Fee Due)</span>
                <h3 className="fw-bold text-dark mb-0 mt-0.5">{students.filter(s => s.is_paused).length}</h3>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Students Table Card */}
      <div className="card border-0 shadow-sm rounded-3 bg-white overflow-hidden">
        {/* Table Filter Bar */}
        <div className="card-header bg-transparent border-bottom p-3">
          <div className="row g-2 align-items-center justify-content-between">
            <div className="col-md-4 col-sm-12">
              <div className="input-group input-group-sm">
                <span className="input-group-text bg-light border-end-0 text-muted ps-3">
                  <i className="bi bi-search"></i>
                </span>
                <input 
                  type="text" 
                  className="form-control bg-light border-start-0 py-2" 
                  placeholder="Search students by name, email, or ID..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button className="btn btn-light border" type="button" onClick={() => setSearchQuery('')}>
                    <i className="bi bi-x"></i>
                  </button>
                )}
              </div>
            </div>

            <div className="col-md-8 col-sm-12 d-flex flex-wrap gap-2 justify-content-md-end">
              <select 
                className="form-select form-select-sm" 
                style={{ width: 'auto', minWidth: '160px' }}
                value={courseFilter}
                onChange={(e) => setCourseFilter(e.target.value)}
              >
                <option value="all">All Track Enrollments</option>
                <option value="none">General Access Only</option>
                {courses.map(c => (
                  <option key={c.id} value={String(c.id)}>{c.title}</option>
                ))}
              </select>

              <select 
                className="form-select form-select-sm" 
                style={{ width: 'auto', minWidth: '160px' }}
                value={feeFilter}
                onChange={(e) => setFeeFilter(e.target.value)}
              >
                <option value="all">All Fee / Access</option>
                <option value="active">Active Access (Paid)</option>
                <option value="paused">Paused (Fee Due)</option>
              </select>

              <button 
                onClick={fetchStudents} 
                className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1.5 px-3 py-1.5 rounded-2"
                title="Refresh student records"
              >
                <i className="bi bi-arrow-clockwise"></i>
                <span>Refresh</span>
              </button>
            </div>
          </div>
        </div>

        {/* Feedback Messages */}
        {error && (
          <div className="alert alert-danger d-flex align-items-center gap-2 m-3 mb-0" role="alert">
            <i className="bi bi-exclamation-triangle-fill"></i>
            <div>{error}</div>
          </div>
        )}

        {/* Table Body */}
        <div className="card-body p-0">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary mb-3" role="status"></div>
              <p className="text-muted small">Loading student accounts...</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="text-center py-5">
              <div className="text-muted mb-3" style={{ fontSize: '2.5rem' }}>
                <i className="bi bi-person-x"></i>
              </div>
              <h6 className="fw-bold text-dark">No Students Found</h6>
              <p className="text-muted small mb-0">
                {searchQuery || courseFilter !== 'all' ? 'No students match your filter criteria.' : 'Click "Create Student Access" to add your first student.'}
              </p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0" style={{ minWidth: '950px' }}>
                <thead className="table-light text-secondary uppercase font-monospace" style={{ fontSize: '0.75rem', letterSpacing: '0.5px' }}>
                  <tr>
                    <th className="ps-4 py-3" style={{ width: '70px' }}>ID</th>
                    <th className="py-3" style={{ width: '250px' }}>Student Info</th>
                    <th className="py-3" style={{ width: '200px' }}>Assigned Course</th>
                    <th className="py-3" style={{ width: '180px' }}>Attendance Rate</th>
                    <th className="py-3 text-center" style={{ width: '110px' }}>Global Rank</th>
                    <th className="py-3" style={{ width: '120px' }}>Joined Date</th>
                    <th className="py-3 text-center" style={{ width: '160px' }}>Fee / Access</th>
                    <th className="py-3 pe-4 text-end" style={{ width: '120px' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedStudents.map((student) => {
                    const total = student.total_classes ? parseInt(student.total_classes) : 0;
                    const attended = student.attended_classes ? parseInt(student.attended_classes) : 0;
                    const rate = total > 0 ? Math.min(100, Math.round((attended / total) * 100)) : 0;

                    return (
                      <tr key={student.id} style={{ transition: 'background-color 0.15s ease' }}>
                        {/* ID */}
                        <td className="ps-4">
                          <span className="badge bg-light text-secondary font-monospace px-2 py-1 border rounded" style={{ fontSize: '11px' }}>
                            #{student.id}
                          </span>
                        </td>

                        {/* Student Info */}
                        <td>
                          <div className="d-flex align-items-center gap-3">
                            <div 
                              className="rounded-circle text-white d-flex align-items-center justify-content-center fw-bold shadow-sm flex-shrink-0"
                              style={{ 
                                width: '38px', 
                                height: '38px', 
                                fontSize: '0.9rem',
                                background: getAvatarGradient(student.name || '')
                              }}
                            >
                              {(student.name || 'S').charAt(0).toUpperCase()}
                            </div>
                            <div className="text-truncate">
                              <span className="fw-bold text-dark d-block text-truncate" style={{ fontSize: '0.88rem' }}>
                                {student.name}
                              </span>
                              <span className="text-muted d-block text-truncate" style={{ fontSize: '0.78rem' }}>
                                <i className="bi bi-envelope me-1"></i>{student.email}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Assigned Course */}
                        <td>
                          {student.course_title ? (
                            <span 
                              className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 px-2.5 py-1.5 fw-semibold text-wrap text-start d-inline-flex align-items-center gap-1.5" 
                              style={{ maxWidth: '220px', fontSize: '11.5px', lineHeight: '1.3' }}
                              title={student.course_title}
                            >
                              <i className="bi bi-journal-bookmark-fill flex-shrink-0"></i>
                              <span>{student.course_title}</span>
                            </span>
                          ) : (
                            <span className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 px-2.5 py-1.5 fw-semibold d-inline-flex align-items-center gap-1" style={{ fontSize: '11.5px' }}>
                              <i className="bi bi-globe2"></i>
                              General Access
                            </span>
                          )}
                        </td>

                        {/* Attendance Rate */}
                        <td>
                          {student.course_id ? (
                            <div className="d-flex flex-column gap-1">
                              <div className="d-flex align-items-center gap-2">
                                <span 
                                  className={`badge px-2 py-0.5 fw-bold ${
                                    rate >= 75 ? 'bg-success' : rate >= 50 ? 'bg-warning text-dark' : 'bg-danger'
                                  }`} 
                                  style={{ fontSize: '11px' }}
                                >
                                  {rate}%
                                </span>
                                <span className="text-muted small font-monospace">
                                  ({attended}/{total} classes)
                                </span>
                              </div>
                              <div>
                                <button
                                  onClick={() => handleOpenAttendanceModal(student)}
                                  className="btn btn-xs btn-outline-info py-0.5 px-2 rounded d-inline-flex align-items-center gap-1 fw-bold text-decoration-none"
                                  style={{ fontSize: '10.5px' }}
                                >
                                  <i className="bi bi-calendar3"></i> View Logs
                                </button>
                              </div>
                            </div>
                          ) : (
                            <span className="badge bg-light text-muted border px-2.5 py-1 fw-normal" style={{ fontSize: '11px' }}>
                              No Classes
                            </span>
                          )}
                        </td>

                        {/* Global Rank */}
                        <td className="text-center">
                          <span className="badge bg-secondary bg-opacity-10 text-secondary border px-2 py-1 fw-semibold font-monospace" style={{ fontSize: '11px' }}>
                            <i className="bi bi-trophy text-warning me-1"></i>
                            {student.rank || 1500}
                          </span>
                        </td>

                        {/* Created Date */}
                        <td>
                          <span className="text-secondary small font-monospace d-block" style={{ fontSize: '11.5px' }}>
                            <i className="bi bi-calendar-event me-1 text-muted"></i>
                            {new Date(student.created_at).toLocaleDateString(undefined, {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })}
                          </span>
                        </td>

                        {/* Fee / Access Toggle */}
                        <td className="text-center">
                          <div className="d-flex flex-column align-items-center justify-content-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleTogglePause(student)}
                              disabled={togglingStudentId === student.id}
                              className="btn p-0 border-0 shadow-none position-relative"
                              style={{
                                width: '48px',
                                height: '26px',
                                borderRadius: '13px',
                                backgroundColor: student.is_paused ? '#e2e8f0' : '#10b981',
                                border: student.is_paused ? '1px solid #cbd5e1' : '1px solid #059669',
                                transition: 'all 0.25s ease',
                                cursor: togglingStudentId === student.id ? 'wait' : 'pointer'
                              }}
                              title={
                                student.is_paused 
                                  ? 'Paused: Click to resume portal access (Fee cleared)' 
                                  : 'Active: Click to pause portal access (Fee unpaid)'
                              }
                            >
                              <span
                                style={{
                                  position: 'absolute',
                                  top: '2px',
                                  left: student.is_paused ? '3px' : '23px',
                                  width: '20px',
                                  height: '20px',
                                  borderRadius: '50%',
                                  backgroundColor: '#ffffff',
                                  boxShadow: '0 2px 4px rgba(0,0,0,0.25)',
                                  transition: 'left 0.25s ease',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '11px',
                                  color: student.is_paused ? '#d97706' : '#10b981'
                                }}
                              >
                                {togglingStudentId === student.id ? (
                                  <span className="spinner-border spinner-border-sm" style={{ width: '10px', height: '10px', borderWidth: '1.5px' }}></span>
                                ) : student.is_paused ? (
                                  <i className="bi bi-pause-fill"></i>
                                ) : (
                                  <i className="bi bi-check-lg"></i>
                                )}
                              </span>
                            </button>
                            <span 
                              className={`badge ${
                                student.is_paused
                                  ? 'bg-warning bg-opacity-10 text-warning border border-warning border-opacity-25'
                                  : 'bg-success bg-opacity-10 text-success border border-success border-opacity-25'
                              } px-2 py-0.5 rounded-pill`}
                              style={{ fontSize: '10px', fontWeight: 600, color: student.is_paused ? '#b45309' : '#059669' }}
                            >
                              {student.is_paused ? 'Paused (Fee Due)' : 'Active (Paid)'}
                            </span>
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="pe-4 text-end">
                          <div className="d-inline-flex align-items-center gap-1.5">
                            {/* EDIT BUTTON */}
                            <button 
                              onClick={() => handleOpenEdit(student)}
                              className="btn btn-sm btn-outline-primary py-1 px-2 rounded-2 d-inline-flex align-items-center gap-1 fw-semibold"
                              style={{ fontSize: '11.5px' }}
                              title="Edit student credentials and course track"
                            >
                              <i className="bi bi-pencil-square"></i>
                              <span>Edit</span>
                            </button>

                            {/* DELETE BUTTON */}
                            <button 
                              onClick={() => handleDeleteStudent(student.id, student.name)} 
                              className="btn btn-sm btn-outline-danger py-1 px-2 rounded-2 d-inline-flex align-items-center"
                              style={{ fontSize: '11.5px' }}
                              title="Revoke student access"
                            >
                              <i className="bi bi-trash3-fill"></i>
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

        {/* Card Footer with Pagination Controls */}
        <div className="card-footer bg-white border-top py-3 px-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div className="text-muted small">
            {filteredStudents.length === 0 ? (
              <span>Showing 0 of 0 students</span>
            ) : (
              <span>
                Showing <span className="fw-bold text-dark">{startIndex + 1}</span> to{' '}
                <span className="fw-bold text-dark">{Math.min(startIndex + pageSize, filteredStudents.length)}</span> of{' '}
                <span className="fw-bold text-dark">{filteredStudents.length}</span> students
                {filteredStudents.length !== students.length && (
                  <span className="text-secondary ms-1">({students.length} total)</span>
                )}
              </span>
            )}
          </div>

          {totalPages > 1 && (
            <nav aria-label="Students pagination">
              <ul className="pagination pagination-sm mb-0 align-items-center gap-1">
                {/* Previous Page */}
                <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                  <button
                    className="page-link rounded-2 px-2.5 py-1 text-secondary border shadow-none"
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    aria-label="Previous"
                    style={{ fontSize: '12px' }}
                  >
                    <i className="bi bi-chevron-left me-1"></i> Prev
                  </button>
                </li>

                {/* First page if far */}
                {getPageNumbers()[0] > 1 && (
                  <>
                    <li className="page-item">
                      <button
                        className="page-link rounded-2 px-2.5 py-1 border text-dark shadow-none"
                        onClick={() => setCurrentPage(1)}
                        style={{ fontSize: '12px' }}
                      >
                        1
                      </button>
                    </li>
                    {getPageNumbers()[0] > 2 && (
                      <li className="page-item disabled">
                        <span className="page-link border-0 text-muted px-1" style={{ fontSize: '12px' }}>...</span>
                      </li>
                    )}
                  </>
                )}

                {/* Page numbers */}
                {getPageNumbers().map((pageNum) => (
                  <li
                    key={pageNum}
                    className={`page-item ${currentPage === pageNum ? 'active' : ''}`}
                  >
                    <button
                      className={`page-link rounded-2 px-2.5 py-1 border shadow-none ${
                        currentPage === pageNum
                          ? 'bg-primary text-white border-primary fw-bold shadow-sm'
                          : 'text-dark bg-white'
                      }`}
                      onClick={() => setCurrentPage(pageNum)}
                      style={{ fontSize: '12px', minWidth: '32px' }}
                    >
                      {pageNum}
                    </button>
                  </li>
                ))}

                {/* Last page if far */}
                {getPageNumbers()[getPageNumbers().length - 1] < totalPages && (
                  <>
                    {getPageNumbers()[getPageNumbers().length - 1] < totalPages - 1 && (
                      <li className="page-item disabled">
                        <span className="page-link border-0 text-muted px-1" style={{ fontSize: '12px' }}>...</span>
                      </li>
                    )}
                    <li className="page-item">
                      <button
                        className="page-link rounded-2 px-2.5 py-1 border text-dark shadow-none"
                        onClick={() => setCurrentPage(totalPages)}
                        style={{ fontSize: '12px' }}
                      >
                        {totalPages}
                      </button>
                    </li>
                  </>
                )}

                {/* Next Page */}
                <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                  <button
                    className="page-link rounded-2 px-2.5 py-1 text-secondary border shadow-none"
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    aria-label="Next"
                    style={{ fontSize: '12px' }}
                  >
                    Next <i className="bi bi-chevron-right ms-1"></i>
                  </button>
                </li>
              </ul>
            </nav>
          )}
        </div>
      </div>

      {/* CREATE STUDENT MODAL */}
      {showModal && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0, 0, 0, 0.55)', zIndex: 1050 }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
              <div className="modal-header bg-primary text-white border-0 py-3 px-4">
                <h5 className="modal-title fw-bold d-flex align-items-center gap-2">
                  <i className="bi bi-person-plus-fill"></i>
                  Create Student Access
                </h5>
                <button 
                  type="button" 
                  className="btn-close btn-close-white" 
                  onClick={() => {
                    setShowModal(false);
                    setFormError('');
                    setFormSuccess('');
                  }} 
                />
              </div>

              <div className="modal-body p-4">
                <p className="text-muted small mb-3">
                  Register new student login credentials. The student will immediately be able to log in to the student portal.
                </p>

                {formError && (
                  <div className="alert alert-danger py-2 px-3 small rounded-3 mb-3 d-flex align-items-center gap-2">
                    <i className="bi bi-exclamation-triangle-fill"></i>
                    <div>{formError}</div>
                  </div>
                )}

                {formSuccess && (
                  <div className="alert alert-success py-2 px-3 small rounded-3 mb-3 d-flex align-items-center gap-2">
                    <i className="bi bi-check-circle-fill"></i>
                    <div>{formSuccess}</div>
                  </div>
                )}

                <form onSubmit={handleAddStudent}>
                  <div className="mb-3">
                    <label className="form-label text-dark small fw-bold mb-1">Full Name *</label>
                    <div className="input-group input-group-sm">
                      <span className="input-group-text bg-light text-muted">
                        <i className="bi bi-person"></i>
                      </span>
                      <input 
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

                  <div className="mb-3">
                    <label className="form-label text-dark small fw-bold mb-1">Email Address *</label>
                    <div className="input-group input-group-sm">
                      <span className="input-group-text bg-light text-muted">
                        <i className="bi bi-envelope"></i>
                      </span>
                      <input 
                        type="email" 
                        className="form-control" 
                        placeholder="student@example.com" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        disabled={submitting}
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label text-dark small fw-bold mb-1">Password *</label>
                    <div className="input-group input-group-sm">
                      <span className="input-group-text bg-light text-muted">
                        <i className="bi bi-key"></i>
                      </span>
                      <input 
                        type={showPassword ? "text" : "password"} 
                        className="form-control" 
                        placeholder="Min 6 characters" 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        disabled={submitting}
                      />
                      <button
                        type="button"
                        className="btn btn-outline-secondary border bg-light text-secondary d-flex align-items-center justify-content-center px-3"
                        onClick={() => setShowPassword(prev => !prev)}
                        title={showPassword ? "Hide password" : "Show password"}
                        tabIndex="-1"
                        style={{ borderColor: '#dee2e6' }}
                      >
                        <i className={`bi ${showPassword ? 'bi-eye-slash-fill' : 'bi-eye-fill'}`}></i>
                      </button>
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="form-label text-dark small fw-bold mb-1">Assigned Course Track</label>
                    <div className="input-group input-group-sm">
                      <span className="input-group-text bg-light text-muted">
                        <i className="bi bi-book"></i>
                      </span>
                      <select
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

                  <button 
                    type="submit" 
                    className="btn btn-primary w-100 py-2 fw-semibold d-flex align-items-center justify-content-center gap-2 rounded-3 shadow-sm"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status"></span>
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

      {/* EDIT STUDENT MODAL */}
      {showEditModal && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0, 0, 0, 0.55)', zIndex: 1050 }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
              <div className="modal-header bg-warning-subtle text-dark border-0 py-3 px-4">
                <h5 className="modal-title fw-bold d-flex align-items-center gap-2">
                  <i className="bi bi-pencil-square text-primary"></i>
                  Edit Student Details
                </h5>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => {
                    setShowEditModal(false);
                    setEditError('');
                    setEditSuccess('');
                  }} 
                />
              </div>

              <div className="modal-body p-4">
                <p className="text-muted small mb-3">
                  Update student name, email, password, or switch their assigned course track.
                </p>

                {editError && (
                  <div className="alert alert-danger py-2 px-3 small rounded-3 mb-3 d-flex align-items-center gap-2">
                    <i className="bi bi-exclamation-triangle-fill"></i>
                    <div>{editError}</div>
                  </div>
                )}

                {editSuccess && (
                  <div className="alert alert-success py-2 px-3 small rounded-3 mb-3 d-flex align-items-center gap-2">
                    <i className="bi bi-check-circle-fill"></i>
                    <div>{editSuccess}</div>
                  </div>
                )}

                <form onSubmit={handleUpdateStudent}>
                  <div className="mb-3">
                    <label className="form-label text-dark small fw-bold mb-1">Full Name *</label>
                    <div className="input-group input-group-sm">
                      <span className="input-group-text bg-light text-muted">
                        <i className="bi bi-person"></i>
                      </span>
                      <input 
                        type="text" 
                        className="form-control" 
                        placeholder="Full Name" 
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        required
                        disabled={editSubmitting}
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label text-dark small fw-bold mb-1">Email Address *</label>
                    <div className="input-group input-group-sm">
                      <span className="input-group-text bg-light text-muted">
                        <i className="bi bi-envelope"></i>
                      </span>
                      <input 
                        type="email" 
                        className="form-control" 
                        placeholder="Email Address" 
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                        required
                        disabled={editSubmitting}
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label text-dark small fw-bold mb-1">
                      New Password <span className="text-muted fw-normal">(Optional - leave blank to keep unchanged)</span>
                    </label>
                    <div className="input-group input-group-sm">
                      <span className="input-group-text bg-light text-muted">
                        <i className="bi bi-key"></i>
                      </span>
                      <input 
                        type={showEditPassword ? "text" : "password"} 
                        className="form-control" 
                        placeholder="Enter new password (optional)" 
                        value={editPassword}
                        onChange={(e) => setEditPassword(e.target.value)}
                        disabled={editSubmitting}
                      />
                      <button
                        type="button"
                        className="btn btn-outline-secondary border bg-light text-secondary d-flex align-items-center justify-content-center px-3"
                        onClick={() => setShowEditPassword(prev => !prev)}
                        title={showEditPassword ? "Hide password" : "Show password"}
                        tabIndex="-1"
                        style={{ borderColor: '#dee2e6' }}
                      >
                        <i className={`bi ${showEditPassword ? 'bi-eye-slash-fill' : 'bi-eye-fill'}`}></i>
                      </button>
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label text-dark small fw-bold mb-1">Assigned Course Track</label>
                    <div className="input-group input-group-sm">
                      <span className="input-group-text bg-light text-muted">
                        <i className="bi bi-book"></i>
                      </span>
                      <select
                        className="form-select"
                        value={editCourseId}
                        onChange={(e) => setEditCourseId(e.target.value)}
                        disabled={editSubmitting}
                      >
                        <option value="">General Access (All Courses)</option>
                        {courses.map(c => (
                          <option key={c.id} value={String(c.id)}>{c.title}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="form-label text-dark small fw-bold mb-1">Fee & Portal Access Status</label>
                    <div className="d-flex align-items-center justify-content-between p-2.5 bg-light rounded-3 border">
                      <div className="me-2">
                        <span className={`fw-semibold d-block small ${editIsPaused ? 'text-warning' : 'text-success'}`}>
                          {editIsPaused ? (
                            <><i className="bi bi-pause-circle-fill me-1"></i> Access Paused (Fee Due)</>
                          ) : (
                            <><i className="bi bi-check-circle-fill me-1"></i> Active Access (Fee Paid)</>
                          )}
                        </span>
                        <span className="text-muted" style={{ fontSize: '11px' }}>
                          {editIsPaused 
                            ? 'Student cannot log in. A polite fee notice will be shown.' 
                            : 'Student can log in and access learning materials normally.'}
                        </span>
                      </div>
                      <div className="form-check form-switch mb-0">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          role="switch"
                          style={{ width: '42px', height: '22px', cursor: 'pointer' }}
                          checked={!editIsPaused}
                          onChange={(e) => setEditIsPaused(!e.target.checked)}
                          disabled={editSubmitting}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="d-flex gap-2">
                    <button 
                      type="button" 
                      className="btn btn-outline-secondary w-50 py-2 fw-semibold rounded-3"
                      onClick={() => setShowEditModal(false)}
                      disabled={editSubmitting}
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="btn btn-primary w-50 py-2 fw-semibold d-flex align-items-center justify-content-center gap-2 rounded-3 shadow-sm"
                      disabled={editSubmitting}
                    >
                      {editSubmitting ? (
                        <>
                          <span className="spinner-border spinner-border-sm" role="status"></span>
                          <span>Updating...</span>
                        </>
                      ) : (
                        <>
                          <i className="bi bi-check2-circle"></i>
                          <span>Save Changes</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STUDENT ATTENDANCE DETAIL & LOGS MODAL */}
      {showAttendanceModal && attendanceStudent && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0, 0, 0, 0.55)', zIndex: 1050 }} tabIndex="-1">
          <div className="modal-dialog modal-xl modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
              
              {/* Modal Header */}
              <div className="modal-header bg-dark text-white border-0 py-3 px-4">
                <div>
                  <h5 className="modal-title fw-bold d-flex align-items-center gap-2">
                    <i className="bi bi-calendar-check text-warning"></i>
                    Attendance Management: {attendanceStudent.name}
                  </h5>
                  <p className="text-secondary mb-0 small" style={{ color: '#cbd5e1' }}>
                    {attendanceStudent.email} &bull; {attendanceStudent.course_title || 'General Access'}
                  </p>
                </div>
                <button 
                  type="button" 
                  className="btn-close btn-close-white" 
                  onClick={() => {
                    setShowAttendanceModal(false);
                    setAttendanceRecords([]);
                    setSelectedDayRecord(null);
                  }} 
                />
              </div>

              {/* Modal Body */}
              <div className="modal-body p-4" style={{ maxHeight: '80vh', overflowY: 'auto' }}>
                {loadingAttendance ? (
                  <div className="text-center py-5">
                    <div className="spinner-border text-primary mb-3" role="status"></div>
                    <p className="text-muted small">Loading attendance logs...</p>
                  </div>
                ) : attendanceError ? (
                  <div className="alert alert-danger" role="alert">
                    <i className="bi bi-exclamation-triangle-fill me-2"></i>{attendanceError}
                  </div>
                ) : (
                  <>
                    {/* Stats Metric Row */}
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
                          <div className="bg-success bg-opacity-10 text-success rounded-circle p-2 d-flex align-items-center justify-content-center" style={{ width: '38px', height: '38px' }}>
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
                          <div className="bg-danger bg-opacity-10 text-danger rounded-circle p-2 d-flex align-items-center justify-content-center" style={{ width: '38px', height: '38px' }}>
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
                            <span className="text-muted small">Completed / past so far</span>
                          </div>
                          <div className="bg-primary bg-opacity-10 text-primary rounded-circle p-2 d-flex align-items-center justify-content-center" style={{ width: '38px', height: '38px' }}>
                            <i className="bi bi-collection-play-fill fs-5"></i>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Main Layout Grid */}
                    <div className="row g-3 mb-4">
                      {/* Left: Interactive Calendar */}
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
                                cellBg = 'rgba(16, 185, 129, 0.12)';
                                textColor = 'text-success';
                                dotColor = '#10b981';
                              } else if (status === 'absent') {
                                cellBg = 'rgba(239, 68, 68, 0.1)';
                                textColor = 'text-danger';
                                dotColor = '#ef4444';
                              } else if (status === 'joined') {
                                cellBg = 'rgba(245, 158, 11, 0.12)';
                                textColor = 'text-warning';
                                dotColor = '#f59e0b';
                              } else if (status === 'upcoming') {
                                cellBg = 'rgba(59, 130, 246, 0.1)';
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
                                    border: isSelected ? '2px solid #3b82f6' : '1px solid transparent',
                                    aspectRatio: '1'
                                  }}
                                >
                                  <div className={`fw-bold ${textColor}`} style={{ fontSize: '0.8rem' }}>{cell.date.getDate()}</div>
                                  {dotColor && (
                                    <div className="mx-auto rounded-circle" style={{ width: '5px', height: '5px', background: dotColor, marginTop: '2px' }} />
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* Legend */}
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

                      {/* Right: Selected Day Drawer & Action */}
                      <div className="col-lg-4 d-flex flex-column gap-3">
                        <div className="card border rounded-3 bg-white shadow-none p-3 d-flex flex-column justify-content-between h-100" style={{ minHeight: '200px', fontSize: '0.8rem' }}>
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
                                  <span className="badge bg-secondary-subtle text-secondary fw-bold" style={{ fontSize: '9px' }}>Selected Class</span>
                                  {(() => {
                                    const status = mGetStatusColor(selectedDayRecord);
                                    if (status === 'present') {
                                      return <span className="badge bg-success rounded-pill px-2 py-0.5 text-white fw-bold" style={{ fontSize: '10px' }}>Present</span>;
                                    } else if (status === 'joined') {
                                      return <span className="badge bg-warning rounded-pill px-2 py-0.5 text-dark fw-bold" style={{ fontSize: '10px' }}>Joined</span>;
                                    } else if (status === 'upcoming') {
                                      return <span className="badge bg-primary rounded-pill px-2 py-0.5 text-white fw-bold" style={{ fontSize: '10px' }}>Upcoming</span>;
                                    } else {
                                      return <span className="badge bg-danger rounded-pill px-2 py-0.5 text-white fw-bold" style={{ fontSize: '10px' }}>Absent</span>;
                                    }
                                  })()}
                                </div>
                                <h6 className="fw-bold text-dark mb-1.5 fs-7">{selectedDayRecord.class_title}</h6>
                                <div className="text-secondary small mb-3">
                                  <p className="mb-1">
                                    <i className="bi bi-calendar-event me-1.5 text-primary"></i>
                                    {new Date(selectedDayRecord.class_date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                                  </p>
                                  <p className="mb-1">
                                    <i className="bi bi-clock me-1.5 text-primary"></i>
                                    {new Date(selectedDayRecord.class_date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                                  </p>
                                </div>

                                {/* Quick Mark Actions */}
                                <div className="border-top pt-2">
                                  <label className="form-label text-muted small fw-bold mb-1.5" style={{ fontSize: '10px' }}>UPDATE ATTENDANCE STATUS:</label>
                                  <div className="d-flex gap-2">
                                    <button 
                                      className="btn btn-sm btn-success flex-fill py-1 fw-bold"
                                      style={{ fontSize: '11px' }}
                                      onClick={() => handleToggleAttendance(selectedDayRecord.class_id, 'present')}
                                      disabled={updatingAttendanceId === selectedDayRecord.class_id}
                                    >
                                      <i className="bi bi-check-circle me-1"></i> Mark Present
                                    </button>
                                    <button 
                                      className="btn btn-sm btn-danger flex-fill py-1 fw-bold"
                                      style={{ fontSize: '11px' }}
                                      onClick={() => handleToggleAttendance(selectedDayRecord.class_id, 'absent')}
                                      disabled={updatingAttendanceId === selectedDayRecord.class_id}
                                    >
                                      <i className="bi bi-x-circle me-1"></i> Mark Absent
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )
                          ) : (
                            <div className="text-center my-auto py-3">
                              <i className="bi bi-info-circle text-muted fs-4 mb-1 d-block"></i>
                              <h6 className="fw-bold text-dark mb-0.5 small">Select a Date</h6>
                              <p className="text-muted mb-0 small">Click on any date in the calendar to view and update class attendance.</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Timeline Table of All Classes */}
                    <div className="card border rounded-3 bg-white shadow-none p-3">
                      <div className="d-flex justify-content-between align-items-center mb-3">
                        <h6 className="fw-bold text-dark mb-0 small">
                          <i className="bi bi-list-task text-primary me-1.5"></i>
                          All Course Live Classes & Attendance Records ({attendanceRecords.length})
                        </h6>
                        <span className="text-muted small" style={{ fontSize: '11px' }}>
                          Tip: Use buttons on the right to manually update student status.
                        </span>
                      </div>
                      
                      <div className="table-responsive">
                        <table className="table table-hover align-middle border mb-0 small">
                          <thead className="table-light">
                            <tr style={{ fontSize: '11px' }}>
                              <th>Class Topic / Title</th>
                              <th>Scheduled Date & Time</th>
                              <th className="text-center">Current Status</th>
                              <th>Joined At</th>
                              <th>Verified At</th>
                              <th className="text-end">Update Attendance</th>
                            </tr>
                          </thead>
                          <tbody>
                            {attendanceRecords.length === 0 ? (
                              <tr>
                                <td colSpan="6" className="text-center py-4 text-muted">No scheduled classes found for this course track.</td>
                              </tr>
                            ) : (
                              attendanceRecords.map((record) => {
                                const status = mGetStatusColor(record);
                                const isPresent = status === 'present';
                                const isAbsent = status === 'absent';
                                const isJoined = status === 'joined';

                                return (
                                  <tr key={record.class_id}>
                                    <td className="fw-bold text-dark">{record.class_title}</td>
                                    <td className="text-secondary font-monospace" style={{ fontSize: '11px' }}>
                                      {new Date(record.class_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} at {new Date(record.class_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </td>
                                    <td className="text-center">
                                      <span className={`badge rounded-pill px-2.5 py-1 fw-bold ${
                                        isPresent ? 'bg-success' :
                                        isJoined ? 'bg-warning text-dark' :
                                        status === 'upcoming' ? 'bg-primary' : 'bg-danger'
                                      }`} style={{ fontSize: '10.5px' }}>
                                        {status.toUpperCase()}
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
                                          className={`btn btn-xs py-1 px-2 fw-semibold rounded ${isPresent ? 'btn-success' : 'btn-outline-success'}`}
                                          style={{ fontSize: '10.5px' }}
                                          onClick={() => handleToggleAttendance(record.class_id, 'present')}
                                          disabled={updatingAttendanceId === record.class_id}
                                          title="Mark Present"
                                        >
                                          <i className="bi bi-check"></i> Present
                                        </button>
                                        <button 
                                          className={`btn btn-xs py-1 px-2 fw-semibold rounded ${isAbsent ? 'btn-danger' : 'btn-outline-danger'}`}
                                          style={{ fontSize: '10.5px' }}
                                          onClick={() => handleToggleAttendance(record.class_id, 'absent')}
                                          disabled={updatingAttendanceId === record.class_id}
                                          title="Mark Absent"
                                        >
                                          <i className="bi bi-x"></i> Absent
                                        </button>
                                      </div>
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

              <div className="modal-footer border-top bg-light py-2 px-3 justify-content-end">
                <button 
                  type="button" 
                  className="btn btn-sm btn-secondary px-3" 
                  onClick={() => setShowAttendanceModal(false)}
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

export default Students;
