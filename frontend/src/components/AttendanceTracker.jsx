import React, { useState, useEffect } from 'react';
import axios from 'axios';

const AttendanceTracker = () => {
  const apiUrl = (import.meta.env.VITE_API_URL || 'https://next-gen-3v3l.onrender.com').replace(/\/+$/, '');
  const token = localStorage.getItem('token');
  const getHeaders = () => ({ headers: { Authorization: `Bearer ${token}` } });

  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDayRecord, setSelectedDayRecord] = useState(null);
  const [activeTab, setActiveTab] = useState('calendar'); // 'calendar' | 'list'

  useEffect(() => {
    const fetchAttendance = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`${apiUrl}/api/attendance/my-attendance`, getHeaders());
        setAttendanceRecords(res.data || []);
      } catch (err) {
        console.error('Error fetching student attendance:', err);
        setError('Failed to load attendance records.');
      } finally {
        setLoading(false);
      }
    };
    fetchAttendance();
  }, []);

  // Compute statistics
  // A class is completed if status is 'completed' or its date is older than now
  const completedClasses = attendanceRecords.filter(
    (r) => r.class_status === 'completed' || new Date(r.class_date) < new Date()
  );
  
  const presentCount = completedClasses.filter(
    (r) => r.attendance_status === 'present'
  ).length;

  const absentCount = completedClasses.length - presentCount;
  
  const attendanceRate = completedClasses.length > 0
    ? Math.round((presentCount / completedClasses.length) * 100)
    : 100;

  // Group completed classes by Month & Year for monthly overall statistics
  const getMonthlyStats = () => {
    const monthlyData = {};

    completedClasses.forEach(record => {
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

  const monthlyStatsList = getMonthlyStats();

  // Calendar calculations
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth(); // 0-indexed

  const firstDayIndex = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const prevMonthDaysCount = new Date(year, month, 0).getDate();

  const cells = [];
  // Previous month padding
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    cells.push({
      date: new Date(year, month - 1, prevMonthDaysCount - i),
      isCurrentMonth: false,
    });
  }
  // Current month days
  for (let i = 1; i <= totalDays; i++) {
    cells.push({
      date: new Date(year, month, i),
      isCurrentMonth: true,
    });
  }
  // Next month padding (make it 35 or 42 grid cells)
  const gridRows = cells.length > 35 ? 6 : 5;
  const paddingCellsNeeded = (gridRows * 7) - cells.length;
  for (let i = 1; i <= paddingCellsNeeded; i++) {
    cells.push({
      date: new Date(year, month + 1, i),
      isCurrentMonth: false,
    });
  }

  const isSameDay = (d1, d2) => {
    return d1.getFullYear() === d2.getFullYear() &&
           d1.getMonth() === d2.getMonth() &&
           d1.getDate() === d2.getDate();
  };

  const getRecordForDate = (date) => {
    return attendanceRecords.find(r => isSameDay(new Date(r.class_date), date));
  };

  const getStatusColor = (record) => {
    if (!record) return 'neutral';
    
    const classTime = new Date(record.class_date);
    const now = new Date();
    
    // Future date
    if (classTime > now && record.class_status !== 'completed') {
      return 'upcoming';
    }

    if (record.attendance_status === 'present') {
      return 'present';
    } else if (record.attendance_status === 'joined') {
      return 'joined';
    } else {
      return 'absent'; // Completed or past class and not present
    }
  };

  const handleDayClick = (cell, record) => {
    if (record) {
      setSelectedDayRecord(record);
    } else {
      setSelectedDayRecord({
        noClass: true,
        date: cell.date
      });
    }
  };

  const handlePrevMonth = () => {
    setCurrentMonth(new Date(year, month - 1, 1));
    setSelectedDayRecord(null);
  };

  const handleNextMonth = () => {
    setCurrentMonth(new Date(year, month + 1, 1));
    setSelectedDayRecord(null);
  };

  return (
    <div className="card rounded-3 border-0 shadow-sm overflow-hidden mb-5" style={{ background: 'var(--bg-card)' }}>
      <style>{`
        .attendance-tab-btn {
          border: none;
          background: transparent;
          font-weight: 600;
          color: var(--text-muted);
          padding: 0.35rem 0.75rem;
          font-size: 0.8rem;
          border-bottom: 2px solid transparent;
          transition: all 0.3s ease;
        }
        .attendance-tab-btn.active {
          color: var(--primary-color);
          border-bottom-color: var(--primary-color);
        }
        .calendar-grid {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 4px;
        }
        .calendar-weekday {
          text-align: center;
          font-size: 0.72rem;
          font-weight: 700;
          text-transform: uppercase;
          color: var(--text-muted);
          padding: 4px 0;
        }
        .calendar-cell {
          aspect-ratio: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          position: relative;
          cursor: pointer;
          border-radius: 8px;
          border: 1px solid transparent;
          transition: all 0.25s ease;
          background: rgba(var(--bs-primary-rgb), 0.02);
        }
        .calendar-cell:hover {
          transform: translateY(-1px);
          box-shadow: 0 3px 6px var(--shadow-color);
          border-color: var(--card-border);
        }
        .calendar-cell.other-month {
          opacity: 0.3;
        }
        .calendar-cell.selected {
          border: 1.5px solid var(--primary-color) !important;
          box-shadow: 0 0 8px rgba(var(--bs-primary-rgb), 0.15);
        }
        .day-number {
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--text-primary);
        }
        .dot-indicator {
          width: 4px;
          height: 4px;
          border-radius: 50%;
          margin-top: 2px;
        }
        .status-badge-dot {
          display: inline-block;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          margin-right: 6px;
        }
        /* Color themes for attendance states */
        .cell-present {
          background: rgba(16, 185, 129, 0.08) !important;
          border-color: rgba(16, 185, 129, 0.15);
        }
        .cell-present .day-number {
          color: #059669;
        }
        .dot-present {
          background-color: #10b981;
          box-shadow: 0 0 6px rgba(16, 185, 129, 0.5);
        }
        
        .cell-absent {
          background: rgba(239, 68, 68, 0.06) !important;
          border-color: rgba(239, 68, 68, 0.1);
        }
        .cell-absent .day-number {
          color: #dc2626;
        }
        .dot-absent {
          background-color: #ef4444;
          box-shadow: 0 0 6px rgba(239, 68, 68, 0.5);
        }

        .cell-joined {
          background: rgba(245, 158, 11, 0.08) !important;
          border-color: rgba(245, 158, 11, 0.15);
        }
        .cell-joined .day-number {
          color: #d97706;
        }
        .dot-joined {
          background-color: #f59e0b;
        }

        .cell-upcoming {
          background: rgba(59, 130, 246, 0.06) !important;
          border-color: rgba(59, 130, 246, 0.12);
        }
        .cell-upcoming .day-number {
          color: #2563eb;
        }
        .dot-upcoming {
          background-color: #3b82f6;
        }
        
        .dot-neutral {
          background-color: transparent;
        }

        /* Circular progress styling */
        .progress-ring-circle {
          transition: stroke-dashoffset 0.35s;
          transform: rotate(-90deg);
          transform-origin: 50% 50%;
        }

        .stats-card-title {
          font-size: 0.68rem !important;
          letter-spacing: 0.5px;
        }
        .stats-card-value {
          font-size: 1.25rem !important;
        }
        .stats-card-subtitle {
          font-size: 0.72rem !important;
        }
      `}</style>

      {/* Header bar */}
      <div className="card-header border-bottom py-2 px-3 d-flex justify-content-between align-items-center bg-transparent">
        <div>
          <h5 className="fw-bold mb-0.5 d-flex align-items-center gap-1.5 text-dark fs-6">
            <i className="bi bi-calendar-check text-primary"></i> Attendance Tracker
          </h5>
          <p className="text-muted mb-0" style={{ fontSize: '0.72rem' }}>Monitor your lecture presence and stay on track</p>
        </div>
        <div className="d-flex rounded-pill bg-light p-0.5">
          <button
            onClick={() => setActiveTab('calendar')}
            className={`attendance-tab-btn rounded-pill px-2.5 py-1 ${activeTab === 'calendar' ? 'active bg-white shadow-sm' : ''}`}
          >
            <i className="bi bi-calendar3 me-1"></i>Calendar
          </button>
          <button
            onClick={() => setActiveTab('list')}
            className={`attendance-tab-btn rounded-pill px-2.5 py-1 ${activeTab === 'list' ? 'active bg-white shadow-sm' : ''}`}
          >
            <i className="bi bi-list-task me-1"></i>History
          </button>
        </div>
      </div>

      <div className="card-body p-3">
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border spinner-border-sm text-primary mb-2" role="status"></div>
            <p className="text-secondary small mb-0">Loading attendance records...</p>
          </div>
        ) : error ? (
          <div className="alert alert-danger rounded-3 py-2 px-3 small" role="alert">
            <i className="bi bi-exclamation-triangle-fill me-2"></i>{error}
          </div>
        ) : (
          <>
            {/* Top row: Summary stats cards */}
            <div className="row g-2 mb-3">
              <div className="col-sm-6 col-lg-3">
                <div className="card rounded-3 border p-2 px-2.5 h-100 bg-transparent">
                  <div className="d-flex align-items-center justify-content-between">
                    <div>
                      <span className="text-muted fw-bold stats-card-title">ATTENDANCE RATE</span>
                      <h4 className="fw-bold mb-0 mt-0.5 stats-card-value" style={{ color: attendanceRate >= 75 ? '#10b981' : '#ef4444' }}>
                        {attendanceRate}%
                      </h4>
                      <span className="text-muted stats-card-subtitle">Target: 75%</span>
                    </div>
                    {/* SVG circular progress indicator */}
                    <div style={{ width: '40px', height: '40px' }}>
                      <svg width="40" height="40" viewBox="0 0 40 40">
                        <circle cx="20" cy="20" r="16" fill="transparent" stroke="rgba(0,0,0,0.05)" strokeWidth="3" />
                        <circle
                          className="progress-ring-circle"
                          cx="20"
                          cy="20"
                          r="16"
                          fill="transparent"
                          stroke={attendanceRate >= 75 ? '#10b981' : '#ef4444'}
                          strokeWidth="3"
                          strokeDasharray="100.53"
                          strokeDashoffset={100.53 - (100.53 * Math.min(attendanceRate, 100)) / 100}
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-sm-6 col-lg-3">
                <div className="card rounded-3 border p-2 px-2.5 h-100 bg-transparent d-flex flex-row align-items-center justify-content-between">
                  <div>
                    <span className="text-muted fw-bold stats-card-title">CLASSES ATTENDED</span>
                    <h4 className="fw-bold mb-0 mt-0.5 text-success stats-card-value">{presentCount}</h4>
                    <span className="text-muted stats-card-subtitle">Checked in present</span>
                  </div>
                  <div className="bg-success-subtle rounded-circle p-1.5 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
                    <i className="bi bi-patch-check-fill text-success fs-6"></i>
                  </div>
                </div>
              </div>

              <div className="col-sm-6 col-lg-3">
                <div className="card rounded-3 border p-2 px-2.5 h-100 bg-transparent d-flex flex-row align-items-center justify-content-between">
                  <div>
                    <span className="text-muted fw-bold stats-card-title">CLASSES MISSED</span>
                    <h4 className="fw-bold mb-0 mt-0.5 text-danger stats-card-value">{absentCount}</h4>
                    <span className="text-muted stats-card-subtitle">Marked absent</span>
                  </div>
                  <div className="bg-danger-subtle rounded-circle p-1.5 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
                    <i className="bi bi-x-circle-fill text-danger fs-6"></i>
                  </div>
                </div>
              </div>

              <div className="col-sm-6 col-lg-3">
                <div className="card rounded-3 border p-2 px-2.5 h-100 bg-transparent d-flex flex-row align-items-center justify-content-between">
                  <div>
                    <span className="text-muted fw-bold stats-card-title">TOTAL CLASSES</span>
                    <h4 className="fw-bold mb-0 mt-0.5 text-primary stats-card-value">{completedClasses.length}</h4>
                    <span className="text-muted stats-card-subtitle">Past classes so far</span>
                  </div>
                  <div className="bg-primary-subtle rounded-circle p-1.5 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
                    <i className="bi bi-collection-play-fill text-primary fs-6"></i>
                  </div>
                </div>
              </div>
            </div>

            {/* TAB CONTENTS */}
            {activeTab === 'calendar' ? (
              <div className="row g-3">
                {/* Left side: Calendar Grid */}
                <div className="col-lg-8">
                  <div className="d-flex justify-content-between align-items-center mb-2.5">
                    <h6 className="fw-bold mb-0 text-dark fs-6">
                      {currentMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                    </h6>
                    <div className="d-flex gap-1.5">
                      <button onClick={handlePrevMonth} className="btn btn-outline-secondary btn-sm rounded-circle p-1 px-2 style-adjust" style={{ fontSize: '0.75rem', lineHeight: 1 }}>
                        <i className="bi bi-chevron-left"></i>
                      </button>
                      <button onClick={handleNextMonth} className="btn btn-outline-secondary btn-sm rounded-circle p-1 px-2 style-adjust" style={{ fontSize: '0.75rem', lineHeight: 1 }}>
                        <i className="bi bi-chevron-right"></i>
                      </button>
                    </div>
                  </div>

                  <div className="calendar-grid">
                    {/* Weekday headers */}
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                      <div className="calendar-weekday" key={day}>{day}</div>
                    ))}

                    {/* Day cells */}
                    {cells.map((cell, idx) => {
                      const record = getRecordForDate(cell.date);
                      const status = getStatusColor(record);
                      const isSelected = selectedDayRecord && isSameDay(selectedDayRecord.noClass ? selectedDayRecord.date : new Date(selectedDayRecord.class_date), cell.date);

                      return (
                        <div
                          key={idx}
                          onClick={() => handleDayClick(cell, record)}
                          className={`calendar-cell 
                            ${cell.isCurrentMonth ? '' : 'other-month'} 
                            ${isSelected ? 'selected' : ''} 
                            ${status === 'present' ? 'cell-present' : ''}
                            ${status === 'absent' ? 'cell-absent' : ''}
                            ${status === 'joined' ? 'cell-joined' : ''}
                            ${status === 'upcoming' ? 'cell-upcoming' : ''}
                          `}
                        >
                          <span className="day-number">{cell.date.getDate()}</span>
                          <span className={`dot-indicator dot-${status}`} />
                        </div>
                      );
                    })}
                  </div>

                  {/* Legend */}
                  <div className="d-flex flex-wrap gap-3 mt-3 fw-semibold text-secondary bg-light p-2.5 rounded-3" style={{ fontSize: '0.72rem' }}>
                    <span className="d-flex align-items-center">
                      <span className="status-badge-dot bg-success"></span> Present
                    </span>
                    <span className="d-flex align-items-center">
                      <span className="status-badge-dot bg-danger"></span> Absent / Missed
                    </span>
                    <span className="d-flex align-items-center">
                      <span className="status-badge-dot bg-warning"></span> Joined / Active
                    </span>
                    <span className="d-flex align-items-center">
                      <span className="status-badge-dot bg-primary"></span> Upcoming
                    </span>
                  </div>
                </div>

                {/* Right side: Detailed drawer for selected date */}
                <div className="col-lg-4 d-flex flex-column gap-3">
                  {/* Selected Date Details Card */}
                  <div className="card rounded-3 border p-3 bg-light d-flex flex-column justify-content-between" style={{ minHeight: '170px', fontSize: '0.8rem' }}>
                    {selectedDayRecord ? (
                      selectedDayRecord.noClass ? (
                        <div className="text-center my-auto py-2">
                          <i className="bi bi-calendar-x text-muted fs-4 mb-1 d-block"></i>
                          <h6 className="fw-bold text-dark mb-0.5 small">No Scheduled Classes</h6>
                          <p className="text-muted mb-0" style={{ fontSize: '0.72rem' }}>
                            {selectedDayRecord.date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
                          </p>
                        </div>
                      ) : (
                        <div>
                          <div className="d-flex align-items-center justify-content-between mb-2">
                            <span className="badge bg-secondary-subtle text-secondary fw-bold" style={{ fontSize: '9px' }}>
                              Class Info
                            </span>
                            {(() => {
                              const status = getStatusColor(selectedDayRecord);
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

                          <h6 className="fw-bold text-dark mb-1.5 fs-6" style={{ fontSize: '0.8rem' }}>{selectedDayRecord.class_title}</h6>
                          
                          <div className="text-secondary mt-2" style={{ fontSize: '0.72rem' }}>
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

                          {selectedDayRecord.recording_link && (
                            <div className="mt-2.5">
                              <a 
                                href={selectedDayRecord.recording_link} 
                                target="_blank" 
                                rel="noreferrer" 
                                className="btn btn-primary btn-sm w-100 rounded-pill py-0.5 fw-bold"
                                style={{ fontSize: '10px' }}
                              >
                                <i className="bi bi-play-circle-fill me-1"></i> Play Recording
                              </a>
                            </div>
                          )}
                        </div>
                      )
                    ) : (
                      <div className="text-center my-auto py-3">
                        <i className="bi bi-info-circle text-muted fs-4 mb-1 d-block"></i>
                        <h6 className="fw-bold text-dark mb-0.5 small">Select a Date</h6>
                        <p className="text-muted mb-0" style={{ fontSize: '0.7rem' }}>Click on a date containing a class dot indicator.</p>
                      </div>
                    )}
                    
                    <div className="border-top pt-1.5 mt-2 text-center text-muted" style={{ fontSize: '9px' }}>
                      Attendance matches lectures immediately after check-in window ends.
                    </div>
                  </div>

                  {/* Monthly Overall Attendance Breakdown Card */}
                  <div className="card rounded-3 border p-3 bg-light" style={{ fontSize: '0.8rem' }}>
                    <h6 className="fw-bold text-dark mb-2.5 d-flex align-items-center gap-1.5" style={{ fontSize: '0.8rem' }}>
                      <i className="bi bi-bar-chart-line-fill text-primary"></i> Monthly Summary
                    </h6>
                    {monthlyStatsList.length === 0 ? (
                      <p className="text-muted small mb-0" style={{ fontSize: '0.72rem' }}>No past monthly data available.</p>
                    ) : (
                      <div className="d-flex flex-column gap-2">
                        {monthlyStatsList.map(stat => {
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
            ) : (
              /* LIST VIEW HISTORY */
              <div className="table-responsive">
                <table className="table table-hover align-middle border-0 mb-0" style={{ fontSize: '0.8rem' }}>
                  <thead className="table-light">
                    <tr>
                      <th className="border-0 px-2.5 py-2">Class Title</th>
                      <th className="border-0 px-2.5 py-2">Scheduled Date & Time</th>
                      <th className="border-0 px-2.5 py-2">Status</th>
                      <th className="border-0 px-2.5 py-2 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendanceRecords.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="text-center py-4 text-muted small">No scheduled classes found.</td>
                      </tr>
                    ) : (
                      attendanceRecords.map((record) => {
                        const status = getStatusColor(record);
                        
                        return (
                          <tr key={record.class_id}>
                            <td className="px-2.5 py-2 fw-semibold text-dark">{record.class_title}</td>
                            <td className="px-2.5 py-2 text-secondary" style={{ fontSize: '0.75rem' }}>
                              <div>{new Date(record.class_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                              <div className="text-muted">{new Date(record.class_date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</div>
                            </td>
                            <td className="px-2.5 py-2">
                              {status === 'present' && (
                                <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2 py-0.5 fw-bold" style={{ fontSize: '11px' }}>
                                  <i className="bi bi-check-circle-fill me-0.5"></i> Present
                                </span>
                              )}
                              {status === 'absent' && (
                                <span className="badge bg-danger-subtle text-danger border border-danger-subtle rounded-pill px-2 py-0.5 fw-bold" style={{ fontSize: '11px' }}>
                                  <i className="bi bi-x-circle-fill me-0.5"></i> Absent
                                </span>
                              )}
                              {status === 'joined' && (
                                <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle rounded-pill px-2 py-0.5 fw-bold" style={{ fontSize: '11px' }}>
                                  <i className="bi bi-hourglass-split me-0.5"></i> Joined
                                </span>
                              )}
                              {status === 'upcoming' && (
                                <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-2 py-0.5 fw-bold" style={{ fontSize: '11px' }}>
                                  <i className="bi bi-calendar-event me-0.5"></i> Upcoming
                                </span>
                              )}
                            </td>
                            <td className="px-2.5 py-2 text-center">
                              {record.recording_link ? (
                                <a 
                                  href={record.recording_link} 
                                  target="_blank" 
                                  rel="noreferrer" 
                                  className="btn btn-outline-primary btn-sm rounded-pill px-2.5 py-0.5"
                                  style={{ fontSize: '11px' }}
                                >
                                  <i className="bi bi-play-circle me-1"></i> Watch
                                </a>
                              ) : (
                                <span className="text-muted small">-</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AttendanceTracker;
