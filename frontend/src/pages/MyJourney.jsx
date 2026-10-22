import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';

// SVG Circular Progress Ring matching NxtWave styling
const CircularProgress = ({ percent }) => {
  const radius = 16;
  const stroke = 3;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  return (
    <svg height={radius * 2} width={radius * 2} style={{ transform: 'rotate(-90deg)' }} className="me-1">
      <circle
        stroke="rgba(0, 0, 0, 0.08)"
        fill="transparent"
        strokeWidth={stroke}
        r={normalizedRadius}
        cx={radius}
        cy={radius}
      />
      <circle
        stroke="#28a745" // Green progress
        fill="transparent"
        strokeWidth={stroke}
        strokeDasharray={circumference + ' ' + circumference}
        style={{ strokeDashoffset, strokeLinecap: 'round', transition: 'stroke-dashoffset 0.35s' }}
        r={normalizedRadius}
        cx={radius}
        cy={radius}
      />
    </svg>
  );
};

const MyJourney = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryCourseId = searchParams.get('courseId');
  const apiUrl = (import.meta.env.VITE_API_URL || 'https://next-gen-3v3l.onrender.com').replace(/\/+$/, '');

  // Core States
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [courseDetails, setCourseDetails] = useState(null);
  const [modules, setModules] = useState([]);

  // Drawer / Side Modal State for detailed module view (Image 3 template)
  const [activeDrawerModule, setActiveDrawerModule] = useState(null);
  const [drawerTab, setDrawerTab] = useState('plan'); // 'plan' | 'cheatsheets'
  const [cheatSheetSearch, setCheatSheetSearch] = useState('');

  // Expanded sub-modules inside drawer or accordion
  const [expandedSubModules, setExpandedSubModules] = useState({});

  // Accordion expanded main modules state
  const [expandedModules, setExpandedModules] = useState(() => {
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      if (user?.id) {
        const stored = localStorage.getItem(`expanded_modules_${user.id}`);
        return stored ? JSON.parse(stored) : {};
      }
    } catch {}
    return {};
  });

  // Completion Tracking
  const [completedItemIds, setCompletedItemIds] = useState([]);
  const [completedVirtualIds, setCompletedVirtualIds] = useState(() => {
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      if (user?.id) {
        const stored = localStorage.getItem(`completed_virtual_${user.id}`);
        return stored ? JSON.parse(stored) : [];
      }
    } catch {}
    return [];
  });

  // Loader & Error
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // User rank
  const [userRank, setUserRank] = useState(() => {
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      return user?.rank || 1;
    } catch {
      return 1;
    }
  });

  const getHeaders = () => {
    const token = localStorage.getItem('token');
    if (!token || token === 'null' || token === 'undefined') return {};
    return { headers: { Authorization: `Bearer ${token}` } };
  };

  // Fetch all courses
  const fetchCourses = async () => {
    try {
      const res = await axios.get(`${apiUrl}/api/courses`);
      const courseList = res.data || [];
      setCourses(courseList);
      if (courseList.length > 0) {
        let chosenId = courseList[0].id.toString();
        // 1. URL Query parameter takes top priority (e.g. /courses?courseId=2)
        if (queryCourseId && courseList.some(c => c.id.toString() === queryCourseId.toString())) {
          chosenId = queryCourseId.toString();
        } else {
          try {
            const userStr = localStorage.getItem('user');
            if (userStr) {
              const user = JSON.parse(userStr);
              if (user?.course_id) {
                const matched = courseList.find(c => c.id === user.course_id);
                if (matched) chosenId = matched.id.toString();
              }
            }
          } catch {}
        }
        setSelectedCourseId(chosenId);
      }
    } catch (err) {
      setError('Could not load course list.');
    }
  };

  const handleSelectCourse = (newId) => {
    const idStr = newId.toString();
    setSelectedCourseId(idStr);
    setSearchParams({ courseId: idStr });
  };

  // Sync if query param changes dynamically
  useEffect(() => {
    if (queryCourseId && courses.length > 0) {
      const match = courses.find(c => c.id.toString() === queryCourseId.toString());
      if (match && selectedCourseId !== match.id.toString()) {
        setSelectedCourseId(match.id.toString());
      }
    }
  }, [queryCourseId, courses]);

  // Fetch course details, modules and progress
  const fetchCourseData = async (courseId) => {
    if (!courseId) return;
    setLoading(true);
    setError('');
    try {
      const detailsRes = await axios.get(`${apiUrl}/api/courses/${courseId}`);
      setCourseDetails(detailsRes.data);
      const fetchedModules = detailsRes.data.modules || [];
      setModules(fetchedModules);
      
      // Do not auto-expand topics by default
      setExpandedSubModules({});

      // Student progress for standard items (safe with token validation)
      const token = localStorage.getItem('token');
      if (token && token !== 'null' && token !== 'undefined') {
        try {
          const progressRes = await axios.get(`${apiUrl}/api/progress`, getHeaders());
          setCompletedItemIds(progressRes.data || []);
        } catch (progErr) {
          console.warn('Could not fetch student progress:', progErr?.message);
          setCompletedItemIds([]);
        }
      } else {
        setCompletedItemIds([]);
      }
    } catch (err) {
      console.error(err);
      setError('Error loading course materials.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  useEffect(() => {
    if (selectedCourseId) {
      fetchCourseData(selectedCourseId);
    }
  }, [selectedCourseId]);

  const isTopicCompleted = (topicId) => {
    if (!topicId) return false;
    return completedItemIds.includes(topicId) || completedVirtualIds.includes(topicId);
  };

  // Dynamic tags generator for modules
  const getModuleTags = (title) => {
    const t = title.toLowerCase();
    if (t.includes('python')) {
      return ['PYTHON'];
    }
    if (t.includes('web') || t.includes('html') || t.includes('css') || t.includes('static') || t.includes('responsive')) {
      return ['HTML', 'CSS', 'BOOTSTRAP'];
    }
    if (t.includes('transformer') || t.includes('llm')) {
      return ['TRANSFORMERS', 'PYTORCH'];
    }
    return ['FULL STACK', 'WEB DEV'];
  };

  // Sequence all elements inside a sub-module into a unified ordered list of topics following Class Video -> Cheat Sheet -> Assessment flow
  const getSubModuleUnifiedTopics = (subMod) => {
    if (!subMod) return [];
    const list = [];

    const liveClassIndexMap = {};
    const liveClasses = subMod.live_classes || [];

    const cleanTitle = (str) => {
      if (!str) return '';
      return str.toLowerCase()
        .replace(/\|?\s*cheat\s*sheet/gi, '')
        .replace(/\|?\s*assessment/gi, '')
        .replace(/\|?\s*quiz/gi, '')
        .replace(/\|?\s*coding\s*practice/gi, '')
        .replace(/\|?\s*practice/gi, '')
        .trim();
    };

    liveClasses.forEach((lc, idx) => {
      liveClassIndexMap[lc.id] = idx;
      list.push({
        id: `live-${lc.id}`,
        rawId: lc.id,
        title: lc.title,
        type: 'live',
        duration: '45 Mins',
        url: lc.meeting_link,
        topicType: 'live',
        sortOrder: idx * 10 + 0
      });
    });

    const findClassIdx = (item, defaultIdx) => {
      if (item.live_class_id && liveClassIndexMap[item.live_class_id] !== undefined) {
        return liveClassIndexMap[item.live_class_id];
      }
      const itemClean = cleanTitle(item.title);
      const matchedIdx = liveClasses.findIndex(c => {
        const cClean = cleanTitle(c.title);
        return cClean && (cClean === itemClean || itemClean.includes(cClean) || cClean.includes(itemClean));
      });
      if (matchedIdx !== -1) return matchedIdx;
      if (liveClasses[defaultIdx]) return defaultIdx;
      return null;
    };

    // Materials (Cheat Sheets / Slides)
    if (subMod.materials) {
      subMod.materials.forEach((mat, idx) => {
        const classIdx = findClassIdx(mat, idx);
        list.push({
          id: `mat-${mat.id}`,
          rawId: mat.id,
          title: mat.title,
          type: 'cheatsheet',
          duration: '15 Mins',
          url: mat.url,
          topicType: 'material',
          live_class_id: mat.live_class_id,
          sortOrder: classIdx !== null ? classIdx * 10 + 1 : 1000 + idx
        });
      });
    }

    // Quizzes / Assessments
    if (subMod.assessments) {
      subMod.assessments.forEach((ass, idx) => {
        const classIdx = findClassIdx(ass, idx);
        list.push({
          id: `ass-${ass.id}`,
          rawId: ass.id,
          title: ass.title,
          type: 'assessment',
          duration: `${ass.duration || 20} Mins`,
          topicType: 'assessment',
          live_class_id: ass.live_class_id,
          sortOrder: classIdx !== null ? classIdx * 10 + 2 : 2000 + idx
        });
      });
    }

    // Coding Labs
    if (subMod.coding_practices) {
      subMod.coding_practices.forEach((cp, idx) => {
        const classIdx = findClassIdx(cp, idx);
        list.push({
          id: `cp-${cp.id}`,
          rawId: cp.id,
          title: cp.title,
          type: 'coding_practice',
          duration: '30 Mins',
          language: cp.language || 'html',
          topicType: 'coding_practice',
          live_class_id: cp.live_class_id,
          sortOrder: classIdx !== null ? classIdx * 10 + 3 : 3000 + idx
        });
      });
    }

    return list.sort((a, b) => a.sortOrder - b.sortOrder);
  };

  // Compute progress for a sub-module
  const getSubModuleProgress = (subMod) => {
    const topics = getSubModuleUnifiedTopics(subMod);
    if (topics.length === 0) return 0;
    let completed = 0;
    topics.forEach(t => {
      if (isTopicCompleted(t.id)) completed++;
    });
    return Math.round((completed / topics.length) * 100);
  };

  // Compute overall course progress
  const getCourseProgressPercentage = () => {
    if (!modules || modules.length === 0) return 0;
    let totalTopics = 0;
    let completedCount = 0;

    modules.forEach(mod => {
      const subs = mod.sub_modules && mod.sub_modules.length > 0 ? mod.sub_modules : [mod];
      subs.forEach(s => {
        const topics = getSubModuleUnifiedTopics(s);
        totalTopics += topics.length;
        topics.forEach(t => {
          if (isTopicCompleted(t.id)) completedCount++;
        });
      });
    });

    if (totalTopics === 0) return 0;
    return Math.round((completedCount / totalTopics) * 100);
  };

  const activeCourseProgress = getCourseProgressPercentage();

  // Toggle sub-module expansion
  const toggleSubModule = (subId) => {
    setExpandedSubModules(prev => ({
      ...prev,
      [subId]: !prev[subId]
    }));
  };

  return (
    <div className="container-fluid py-4 px-md-4 min-vh-100 position-relative" style={{ fontSize: '0.92rem' }}>
      {styleRules}

      {error && (
        <div className="alert alert-warning shadow-sm mb-4 py-2.5 px-3 text-center rounded-3" role="alert" style={{ fontSize: '0.85rem' }}>
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          {error}
        </div>
      )}

      {loading ? (
        <div className="d-flex justify-content-center align-items-center py-5 min-vh-50">
          <div className="spinner-border text-warning" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      ) : courseDetails ? (
        <div>
          
          {/* Top Selector & Dynamic Leaderboard Rank (Image 1 Template) */}
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3 p-3.5 rounded-3 border shadow-xs" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)' }}>
            <div>
              <span className="text-uppercase fw-bold text-secondary font-monospace" style={{ fontSize: '10px', letterSpacing: '0.8px' }}>
                ACTIVE TRACK SELECTOR
              </span>
              <select 
                className="form-select form-select-sm fw-bold border-2 mt-1 rounded-2" 
                style={{ borderColor: '#eab308', minWidth: '280px', height: '38px', fontSize: '0.88rem', backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }}
                value={selectedCourseId}
                onChange={(e) => handleSelectCourse(e.target.value)}
              >
                {courses.map(c => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
            </div>
            <div className="text-md-end">
              <div className="small text-muted fw-semibold" style={{ fontSize: '11px' }}>Dynamic Leaderboard Rank</div>
              <div className="fs-5 fw-bold" style={{ color: 'var(--text-primary)' }}><i className="bi bi-trophy-fill me-1.5 text-warning"></i>#{userRank}</div>
            </div>
          </div>

          {/* Course Progress Banner (Image 1 Template) */}
          <div className="card mb-4 rounded-3 border shadow-xs overflow-hidden" style={{ borderLeft: '6px solid #eab308', backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)' }}>
            <div className="card-body p-4">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <div className="d-flex align-items-center gap-2">
                  <span className="badge text-dark px-2.5 py-1 rounded-2 fw-bold" style={{ backgroundColor: '#eab308', fontSize: '0.75rem' }}>Goal 1</span>
                  <h5 className="fw-bold mb-0 fs-5" style={{ color: 'var(--text-primary)' }}>
                    {courseDetails.title}
                  </h5>
                </div>
                <span className="fw-bold fs-5 text-warning">{activeCourseProgress}%</span>
              </div>
              <div className="text-muted small mb-3" style={{ fontSize: '0.78rem' }}>
                Track Schedule • Personal Learning Pace ({courseDetails.difficulty || 'Beginner'} level)
              </div>
              <div className="progress" style={{ height: '8px', borderRadius: '4px', backgroundColor: 'var(--card-border)' }}>
                <div 
                  className="progress-bar" 
                  role="progressbar" 
                  style={{ width: `${activeCourseProgress}%`, borderRadius: '4px', backgroundColor: '#0284c7' }} 
                  aria-valuenow={activeCourseProgress} 
                  aria-valuemin="0" 
                  aria-valuemax="100"
                ></div>
              </div>
            </div>
          </div>

          {/* Growth Cycles / Goals Accordion Sections (Matching User Screenshot Template) */}
          {modules.length === 0 ? (
            <div className="alert alert-light text-center py-4 border rounded-3">No modules found for this course track.</div>
          ) : (
            <div className="d-flex flex-column gap-5 mb-5">
              {(() => {
                // Get student registration date from session user
                let userRegDate = null;
                try {
                  const u = JSON.parse(localStorage.getItem('user'));
                  if (u?.created_at) userRegDate = u.created_at;
                } catch {}

                const formatDateShort = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

                const calcCycleDates = (regDateStr, cIndex) => {
                  let regDate = regDateStr ? new Date(regDateStr) : new Date('2025-09-15');
                  if (isNaN(regDate.getTime())) regDate = new Date('2025-09-15');

                  const cycleDurations = [99, 162, 120, 150];
                  const duration = cycleDurations[cIndex] || 120;

                  let startDayOffset = 0;
                  for (let i = 0; i < cIndex; i++) {
                    startDayOffset += (cycleDurations[i] || 120) + 1;
                  }

                  const cycleStartDate = new Date(regDate.getTime() + startDayOffset * 24 * 60 * 60 * 1000);
                  const cycleEndDate = new Date(cycleStartDate.getTime() + (duration - 1) * 24 * 60 * 60 * 1000);

                  return `(${formatDateShort(cycleStartDate)} to ${formatDateShort(cycleEndDate)}) - ${duration} Days`;
                };

                // Group modules by learning_cycle or Goal
                const cycleMap = new Map();

                modules.forEach((mod, idx) => {
                  const cycleName = mod.learning_cycle || `Growth Cycle ${Math.floor(idx / 4) + 1}`;
                  if (!cycleMap.has(cycleName)) {
                    const cycleCount = cycleMap.size + 1;
                    cycleMap.set(cycleName, {
                      cycleName,
                      goalTitle: `Growth Cycle ${cycleCount}`,
                      datesText: calcCycleDates(userRegDate, cycleCount - 1),
                      accentColor: cycleCount === 1 ? '#009bf2' : cycleCount === 2 ? '#eab308' : cycleCount === 3 ? '#8b5cf6' : '#10b981',
                      modules: []
                    });
                  }
                  cycleMap.get(cycleName).modules.push(mod);
                });

                return Array.from(cycleMap.values()).map((cycleGroup, gIdx) => (
                  <div 
                    key={gIdx} 
                    className="growth-cycle-section position-relative" 
                    style={{ borderLeft: `4px solid ${cycleGroup.accentColor}`, paddingLeft: '20px' }}
                  >
                    {/* Section Title Header Bar */}
                    <div className="d-flex align-items-center justify-content-between mb-3.5">
                      <div className="d-flex align-items-center gap-2">
                        <h5 className="fw-bold mb-0 fs-5" style={{ color: cycleGroup.accentColor }}>
                          {cycleGroup.goalTitle}
                        </h5>
                      </div>
                      {/* Top right horizontal accent bar matching screenshot */}
                      <div 
                        className="d-none d-sm-block rounded-pill" 
                        style={{ height: '4px', width: '80px', backgroundColor: cycleGroup.accentColor }}
                      ></div>
                    </div>

                    {/* Module Cards inside this Growth Cycle / Goal */}
                    <div className="d-flex flex-column gap-3">
                      {cycleGroup.modules.map((mod, idx) => {
                        const tags = getModuleTags(mod.title);
                        const subModules = mod.sub_modules && mod.sub_modules.length > 0 ? mod.sub_modules : [];
                        
                        // Calculate main module progress based on sub-modules
                        let subTotal = 0;
                        subModules.forEach(s => subTotal += getSubModuleProgress(s));
                        const modProgress = subModules.length > 0 ? Math.round(subTotal / subModules.length) : 0;

                        return (
                          <div 
                            key={mod.id} 
                            className="card module-track-card rounded-3 border shadow-2xs transition-all"
                            onClick={() => setActiveDrawerModule(mod)}
                            style={{ 
                              cursor: 'pointer', 
                              backgroundColor: 'var(--bg-card)', 
                              borderColor: mod.is_locked ? 'rgba(239, 68, 68, 0.4)' : 'var(--card-border)',
                              opacity: mod.is_locked ? 0.88 : 1
                            }}
                          >
                            <div className="card-body p-3.5 d-flex align-items-center justify-content-between">
                              <div className="d-flex align-items-center gap-3 text-truncate">
                                <div className="d-flex flex-column text-truncate">
                                  <div className="d-flex align-items-center gap-2 mb-0.5">
                                    <h6 className="fw-semibold mb-0 text-truncate" style={{ fontSize: '0.96rem', color: 'var(--text-primary)' }}>
                                      {mod.title}
                                    </h6>
                                    {mod.is_locked && (
                                      <span 
                                        className="badge rounded-pill d-inline-flex align-items-center gap-1 text-danger border shadow-2xs"
                                        style={{ 
                                          backgroundColor: 'rgba(239, 68, 68, 0.12)', 
                                          borderColor: 'rgba(239, 68, 68, 0.3)',
                                          fontSize: '0.7rem',
                                          fontWeight: '700',
                                          padding: '2px 8px'
                                        }}
                                      >
                                        <i className="bi bi-lock-fill"></i> LOCKED
                                      </span>
                                    )}
                                    <div className="d-flex flex-wrap gap-1.5 ms-2">
                                      {tags.map((tag, tIdx) => (
                                        <span 
                                          key={tIdx} 
                                          className="tech-badge"
                                          style={{ 
                                            backgroundColor: tag === 'PYTHON' ? 'rgba(34, 197, 94, 0.15)' : 'rgba(234, 179, 8, 0.15)',
                                            color: tag === 'PYTHON' ? '#10b981' : '#f59e0b',
                                            border: '1px solid ' + (tag === 'PYTHON' ? 'rgba(34, 197, 94, 0.3)' : 'rgba(234, 179, 8, 0.3)'),
                                            fontSize: '0.72rem',
                                            fontWeight: '700',
                                            borderRadius: '20px',
                                            padding: '2px 10px'
                                          }}
                                        >
                                          {tag}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <div className="flex-shrink-0 d-flex align-items-center gap-3">
                                {mod.is_locked ? (
                                  <div className="d-flex align-items-center gap-2">
                                    <span 
                                      className="badge rounded-circle p-2 d-flex align-items-center justify-content-center"
                                      style={{ 
                                        backgroundColor: 'rgba(239, 68, 68, 0.15)', 
                                        color: '#ef4444',
                                        width: '32px',
                                        height: '32px'
                                      }}
                                      title="Module is Locked"
                                    >
                                      <i className="bi bi-lock-fill fs-6"></i>
                                    </span>
                                    <i className="bi bi-chevron-right text-secondary fs-6 opacity-50"></i>
                                  </div>
                                ) : (
                                  <>
                                    <span className="text-muted small fw-semibold" style={{ fontSize: '0.82rem' }}>{modProgress}%</span>
                                    <CircularProgress percent={modProgress} />
                                    <i className="bi bi-chevron-right text-secondary fs-6"></i>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ));
              })()}
            </div>
          )}

        </div>
      ) : (
        <div 
          className="card border rounded-4 p-5 text-center shadow-sm my-4" 
          style={{ 
            backgroundColor: 'var(--bg-card)', 
            borderColor: 'rgba(234, 179, 8, 0.3)' 
          }}
        >
          <div 
            className="d-inline-flex align-items-center justify-content-center rounded-circle mx-auto mb-3" 
            style={{ width: '64px', height: '64px', backgroundColor: 'rgba(234, 179, 8, 0.12)', color: '#fbbf24' }}
          >
            <i className="bi bi-mortarboard-fill fs-2"></i>
          </div>
          <h5 className="fw-bold mb-2" style={{ color: 'var(--text-primary)' }}>Select a Course to View Learning Journey</h5>
          <p className="small mb-4 mx-auto" style={{ color: 'var(--text-secondary, #94a3b8)', maxWidth: '440px' }}>
            Choose your enrolled course track to explore learning cycles, structured roadmap topics, practice problems, and cheat sheets.
          </p>
          {courses.length > 0 && (
            <div className="d-flex justify-content-center">
              <select 
                className="form-select w-auto fw-semibold px-4 py-2 rounded-pill shadow-xs"
                value={selectedCourseId || ''}
                onChange={(e) => handleSelectCourse(e.target.value)}
                style={{ 
                  backgroundColor: 'var(--bg-card)', 
                  color: 'var(--text-primary)', 
                  borderColor: '#eab308',
                  borderWidth: '1.5px'
                }}
              >
                <option value="" disabled>Select your course track...</option>
                {courses.map(c => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* High-End Centered Pop-up Modal Dialog */}
      {activeDrawerModule && (
        <div className="module-modal-overlay" onClick={() => setActiveDrawerModule(null)}>
          <div className="module-modal-container shadow-2xl" onClick={(e) => e.stopPropagation()}>
            
            {/* Modal Header Bar (Deep Slate Gradient) */}
            <div className="p-4 text-white d-flex justify-content-between align-items-start" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)' }}>
              <div>
                <div className="d-flex align-items-center gap-2 mb-1.5">
                  <span className="badge rounded-pill fw-bold text-dark px-2.5 py-1" style={{ background: 'linear-gradient(135deg, #facc15, #eab308)', fontSize: '0.68rem', letterSpacing: '0.5px' }}>
                    {(activeDrawerModule.learning_cycle || 'Growth Cycle 1').replace(/growth\s*cycle/gi, 'GOAL').toUpperCase()} • MODULE OVERVIEW
                  </span>
                  <span className="badge bg-success-subtle text-success fw-bold rounded-pill" style={{ fontSize: '0.68rem' }}>
                    {getSubModuleProgress(activeDrawerModule.sub_modules?.[0])}% Completed
                  </span>
                </div>
                <h4 className="fw-bold text-white mb-2 fs-4">{activeDrawerModule.title}</h4>
                <div className="d-flex align-items-center gap-3">
                  <div className="progress flex-grow-1" style={{ height: '6px', maxWidth: '240px', backgroundColor: '#334155' }}>
                    <div 
                      className="progress-bar" 
                      style={{ width: `${getSubModuleProgress(activeDrawerModule.sub_modules?.[0])}%`, backgroundColor: '#eab308' }}
                    ></div>
                  </div>
                  <span className="text-secondary small font-monospace" style={{ fontSize: '0.75rem' }}>
                    <i className="bi bi-clock me-1"></i> 55 Hrs Track Outcome
                  </span>
                </div>
              </div>
              <button 
                type="button" 
                className="btn-close btn-close-white opacity-75 hover-opacity-100" 
                onClick={() => setActiveDrawerModule(null)}
                aria-label="Close"
              ></button>
            </div>

            {/* Modal Navigation Tabs (Pill Switcher Layout) */}
            {(() => {
              const totalCheatSheets = (activeDrawerModule.materials?.length || 0) + (activeDrawerModule.sub_modules?.reduce((acc, s) => acc + (s.materials?.length || 0), 0) || 0);

              return (
                <div className="border-bottom px-4 py-2.5 d-flex gap-2" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)' }}>
                  <button 
                    className="btn btn-sm fw-bold px-3.5 py-1.5 rounded-pill transition-all border-0"
                    onClick={() => setDrawerTab('plan')}
                    style={{ 
                      fontSize: '0.85rem',
                      backgroundColor: drawerTab === 'plan' ? '#eab308' : 'transparent',
                      color: drawerTab === 'plan' ? '#0f172a' : 'var(--text-secondary, #94a3b8)'
                    }}
                  >
                    <i className="bi bi-layers-fill me-1.5"></i> Course Plan ({activeDrawerModule.sub_modules?.length || 0})
                  </button>
                  <button 
                    className="btn btn-sm fw-bold px-3.5 py-1.5 rounded-pill transition-all border-0"
                    onClick={() => setDrawerTab('cheatsheets')}
                    style={{ 
                      fontSize: '0.85rem',
                      backgroundColor: drawerTab === 'cheatsheets' ? '#eab308' : 'transparent',
                      color: drawerTab === 'cheatsheets' ? '#0f172a' : 'var(--text-secondary, #94a3b8)'
                    }}
                  >
                    <i className="bi bi-file-earmark-code-fill me-1.5"></i> Cheat Sheets ({totalCheatSheets})
                  </button>
                </div>
              );
            })()}

            {/* Modal Body Content */}
            <div className="p-4 overflow-y-auto" style={{ maxHeight: 'calc(88vh - 170px)', backgroundColor: 'var(--bg-color)' }}>
              
              {activeDrawerModule.is_locked && (
                <div className="alert border-0 rounded-3 mb-3.5 p-3 d-flex align-items-center gap-3 shadow-xs" style={{ backgroundColor: 'rgba(239, 68, 68, 0.12)', color: '#ef4444' }}>
                  <i className="bi bi-lock-fill fs-3 flex-shrink-0"></i>
                  <div>
                    <div className="fw-bold" style={{ fontSize: '0.92rem' }}>This Module is Currently Locked</div>
                    <div className="small opacity-85" style={{ fontSize: '0.8rem' }}>The instructor has locked this module for your batch. Topics will unlock as the curriculum progresses.</div>
                  </div>
                </div>
              )}

              {drawerTab === 'plan' && (
                <div className="d-flex flex-column gap-3">
                  {(!activeDrawerModule.sub_modules || activeDrawerModule.sub_modules.length === 0) ? (
                    <div className="alert alert-light text-center py-4 border rounded-3" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)', color: 'var(--text-muted)' }}>
                      No topics published in this module yet.
                    </div>
                  ) : (
                    activeDrawerModule.sub_modules.map((subMod, sIdx) => {
                      const isSubOpen = Boolean(expandedSubModules[subMod.id]); // closed by default
                      const topics = getSubModuleUnifiedTopics(subMod);
                      const isLocked = activeDrawerModule.is_locked || subMod.is_locked;

                      return (
                        <div key={subMod.id} className="submodule-section border rounded-3 shadow-xs overflow-hidden" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)' }}>
                          
                          {/* Sub-Module Header Accordion */}
                          <div 
                            className="submodule-header p-3 d-flex align-items-center justify-content-between"
                            onClick={() => toggleSubModule(subMod.id)}
                            style={{ cursor: 'pointer', backgroundColor: 'var(--bg-card)' }}
                          >
                            <div className="d-flex align-items-center gap-2.5">
                              <span 
                                className="badge font-monospace fw-bold px-2 py-1 rounded" 
                                style={{ 
                                  fontSize: '10px', 
                                  letterSpacing: '0.5px',
                                  backgroundColor: 'rgba(234, 179, 8, 0.15)', 
                                  color: '#fbbf24', 
                                  border: '1px solid rgba(234, 179, 8, 0.35)' 
                                }}
                              >
                                TOPIC {sIdx + 1}
                              </span>
                              <h6 className="fw-bold mb-0" style={{ fontSize: '0.92rem', color: 'var(--text-primary)' }}>{subMod.title}</h6>
                              {subMod.is_locked && (
                                <span 
                                  className="badge rounded-pill text-danger border" 
                                  style={{ 
                                    backgroundColor: 'rgba(239, 68, 68, 0.12)', 
                                    borderColor: 'rgba(239, 68, 68, 0.3)', 
                                    fontSize: '9px', 
                                    fontWeight: 700 
                                  }}
                                >
                                  <i className="bi bi-lock-fill me-1"></i>LOCKED
                                </span>
                              )}
                            </div>
                            <i className={`bi ${isSubOpen ? 'bi-chevron-up' : 'bi-chevron-down'}`} style={{ color: 'var(--text-secondary, #94a3b8)' }}></i>
                          </div>

                          {/* Sub-Module Timeline Topics */}
                          {isSubOpen && (
                            <div className="submodule-topics p-3 border-top d-flex flex-column gap-2.5" style={{ borderColor: 'var(--card-border)' }}>
                              {topics.length === 0 ? (
                                <p className="small mb-0 italic py-1" style={{ color: 'var(--text-muted, #94a3b8)' }}>No sessions added to this topic yet.</p>
                              ) : (
                                topics.map((topic, tIdx) => {
                                  const completed = isTopicCompleted(topic.id);

                                  return (
                                    <div 
                                      key={topic.id || tIdx} 
                                      className="topic-item-card p-3 rounded-3 border d-flex align-items-center justify-content-between shadow-xs transition-all"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (isLocked) {
                                          alert("This module is currently locked by the instructor.");
                                          return;
                                        }
                                        setActiveDrawerModule(null);
                                        const targetCourseId = activeDrawerModule?.course_id || selectedCourseId || (courses[0]?.id) || 1;
                                        navigate(`/course-detail/${targetCourseId}/${activeDrawerModule.id}/${topic.id}`);
                                      }}
                                      style={{ 
                                        cursor: isLocked ? 'not-allowed' : 'pointer', 
                                        backgroundColor: 'var(--bg-card)', 
                                        borderColor: 'var(--card-border)',
                                        opacity: isLocked ? 0.65 : 1
                                      }}
                                    >
                                      <div className="d-flex align-items-center gap-3 text-truncate">
                                        
                                        {/* Status Checkmark */}
                                        <div className="flex-shrink-0">
                                          {completed ? (
                                            <i className="bi bi-check-circle-fill text-success fs-5"></i>
                                          ) : (
                                            <div className="rounded-circle border-2" style={{ width: '18px', height: '18px', borderColor: 'var(--card-border, #475569)', borderWidth: '2px', borderStyle: 'solid' }}></div>
                                          )}
                                        </div>

                                        {/* Asset Icon */}
                                        <div className="topic-icon-wrap flex-shrink-0 d-flex align-items-center justify-content-center rounded-circle" style={{ width: '32px', height: '32px', backgroundColor: 'var(--bg-color)' }}>
                                          {topic.topicType === 'live' ? (
                                            <i className="bi bi-camera-video text-primary" style={{ fontSize: '0.85rem' }}></i>
                                          ) : topic.topicType === 'material' ? (
                                            <i className="bi bi-file-earmark-text text-info" style={{ fontSize: '0.85rem' }}></i>
                                          ) : topic.topicType === 'assessment' ? (
                                            <i className="bi bi-clipboard-check text-danger" style={{ fontSize: '0.85rem' }}></i>
                                          ) : (
                                            <i className="bi bi-code-slash text-success" style={{ fontSize: '0.85rem' }}></i>
                                          )}
                                        </div>

                                        {/* Title & Metadata */}
                                        <div className="text-truncate">
                                          <h6 className="fw-semibold mb-0.5 text-truncate" style={{ fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                                            {topic.title}
                                          </h6>
                                          <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary, #94a3b8)' }}>
                                            {topic.duration} • <span className="text-capitalize">{topic.topicType === 'live' ? 'Video' : topic.topicType === 'material' ? 'Cheat Sheet' : topic.topicType === 'assessment' ? 'Assessment' : 'Practice'}</span>
                                          </span>
                                        </div>
                                      </div>

                                      {isLocked ? (
                                        <span className="badge rounded-pill d-flex align-items-center gap-1 flex-shrink-0 text-danger border" style={{ backgroundColor: 'rgba(239, 68, 68, 0.12)', borderColor: 'rgba(239, 68, 68, 0.25)', fontSize: '0.72rem', fontWeight: 600 }}>
                                          <i className="bi bi-lock-fill"></i> Locked
                                        </span>
                                      ) : (
                                        <i className="bi bi-chevron-right flex-shrink-0" style={{ fontSize: '0.8rem', color: 'var(--text-secondary, #94a3b8)' }}></i>
                                      )}
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          )}

                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* Cheat Sheets Tab */}
              {drawerTab === 'cheatsheets' && (
                <div className="d-flex flex-column gap-4">
                  {/* Search Bar */}
                  <div className="position-relative">
                    <input 
                      type="text" 
                      className="form-control border ps-3.5 pe-5 py-2 rounded-3 shadow-2xs"
                      placeholder="Search Cheat Sheet..."
                      value={cheatSheetSearch}
                      onChange={(e) => setCheatSheetSearch(e.target.value)}
                      style={{ 
                        fontSize: '0.88rem', 
                        backgroundColor: 'var(--bg-card)', 
                        color: 'var(--text-primary)', 
                        borderColor: 'var(--card-border)' 
                      }}
                    />
                    <i className="bi bi-search position-absolute" style={{ right: '15px', top: '50%', transform: 'translateY(-50%)', fontSize: '0.9rem', color: 'var(--text-secondary, #94a3b8)' }}></i>
                  </div>

                  {(() => {
                    const sections = [];
                    
                    // Collect materials per sub-module
                    if (activeDrawerModule.sub_modules && activeDrawerModule.sub_modules.length > 0) {
                      activeDrawerModule.sub_modules.forEach(sub => {
                        let mats = sub.materials || [];
                        if (cheatSheetSearch.trim()) {
                          const q = cheatSheetSearch.toLowerCase();
                          mats = mats.filter(m => m.title.toLowerCase().includes(q));
                        }
                        if (mats.length > 0) {
                          sections.push({ topicTitle: sub.title, materials: mats });
                        }
                      });
                    }

                    // Collect main module materials if any
                    let mainMats = activeDrawerModule.materials || [];
                    if (cheatSheetSearch.trim()) {
                      const q = cheatSheetSearch.toLowerCase();
                      mainMats = mainMats.filter(m => m.title.toLowerCase().includes(q));
                    }
                    if (mainMats.length > 0) {
                      sections.unshift({ topicTitle: activeDrawerModule.title, materials: mainMats });
                    }

                    if (sections.length === 0) {
                      return <div className="alert alert-light text-center py-4 border rounded-3" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)', color: 'var(--text-muted)' }}>No cheat sheets found.</div>;
                    }

                    return sections.map((sec, sIdx) => (
                      <div key={sIdx} className="cheat-sheet-group">
                        <h6 className="fw-bold mb-3" style={{ fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                          {sec.topicTitle}
                        </h6>
                        {/* 2-Column Grid */}
                        <div className="row row-cols-1 row-cols-sm-2 g-3">
                          {sec.materials.map((mat) => (
                            <div key={mat.id} className="col">
                              <div 
                                className="card h-100 border rounded-3 p-3 shadow-2xs hover-shadow transition-all d-flex flex-row align-items-center gap-3"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveDrawerModule(null);
                                  const targetCourseId = activeDrawerModule?.course_id || selectedCourseId || (courses[0]?.id) || 1;
                                  const targetModuleId = mat.module_id || activeDrawerModule.id;
                                  navigate(`/course-detail/${targetCourseId}/${targetModuleId}/mat-${mat.id}`);
                                }}
                                style={{ 
                                  cursor: 'pointer', 
                                  backgroundColor: 'var(--bg-card)', 
                                  borderColor: 'var(--card-border)' 
                                }}
                              >
                                <div 
                                  className="flex-shrink-0 d-flex align-items-center justify-content-center rounded-3" 
                                  style={{ width: '42px', height: '42px', backgroundColor: 'rgba(147, 51, 234, 0.15)' }}
                                >
                                  <i className="bi bi-book-fill fs-5" style={{ color: '#c084fc' }}></i>
                                </div>
                                <div className="text-truncate">
                                  <h6 className="fw-semibold mb-0 text-truncate" style={{ fontSize: '0.84rem', lineHeight: '1.35', color: 'var(--text-primary)' }} title={mat.title}>
                                    {mat.title}
                                  </h6>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              )}

            </div>

          </div>
        </div>
      )}

    </div>
  );
};

// Premium Stylesheet matching NxtWave design assets (Images 1, 2, and 3)
const styleRules = (
  <style>{`
    .tech-badge {
      font-size: 0.65rem;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 4px;
      letter-spacing: 0.5px;
      display: inline-block;
    }
    
    .module-track-card {
      border: 1px solid #e2e8f0;
      transition: all 0.2s ease-in-out;
    }
    .module-track-card {
      background-color: var(--bg-card) !important;
      border: 1px solid var(--card-border) !important;
      transition: all 0.2s ease-in-out;
    }
    .module-track-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 20px var(--shadow-color) !important;
      border-color: #0284c7 !important;
    }

    /* High-End Centered Pop-up Modal Styles */
    .module-modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background-color: rgba(15, 23, 42, 0.75);
      backdrop-filter: blur(8px);
      z-index: 1050;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.25rem;
      animation: modalFadeIn 0.2s ease-out;
    }
    .module-modal-container {
      width: 100%;
      max-width: 820px;
      max-height: 88vh;
      background-color: var(--bg-card) !important;
      border: 1px solid var(--card-border) !important;
      border-radius: 20px;
      display: flex;
      flex-direction: column;
      box-shadow: 0 25px 60px -15px rgba(0, 0, 0, 0.45);
      overflow: hidden;
      animation: modalPopIn 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .submodule-section {
      background-color: var(--bg-card) !important;
      border: 1px solid var(--card-border) !important;
      box-shadow: 0 2px 8px var(--shadow-color);
      transition: all 0.2s ease;
    }

    .topic-item-card {
      background-color: var(--bg-card) !important;
      border: 1px solid var(--card-border) !important;
      box-shadow: 0 2px 6px var(--shadow-color), 0 1px 2px var(--shadow-color);
      transition: all 0.2s ease-in-out;
    }
    .topic-item-card:hover {
      border-color: #0284c7 !important;
      transform: translateY(-1px);
      box-shadow: 0 6px 16px var(--shadow-color) !important;
    }

    @keyframes modalPopIn {
      from { opacity: 0; transform: scale(0.94) translateY(12px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }
    @keyframes modalFadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
  `}</style>
);

export default MyJourney;
