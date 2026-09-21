import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { reviews } from '../data/dummyData';

const fallbackCourses = [
  {
    id: 1,
    title: 'Generative AI Fundamentals',
    category: 'Gen AI Developer',
    description: 'Master LLMs, Prompt Engineering, and build AI agents from scratch.',
    difficulty: 'Beginner'
  },
  {
    id: 2,
    title: 'Fullstack Web Dev',
    category: 'Fullstack Web Dev',
    description: 'Learn MERN stack and build production-ready web applications.',
    difficulty: 'Intermediate'
  },
  {
    id: 3,
    title: 'Digital Marketing',
    category: 'Digital Marketing',
    description: 'Master SEO, SEM, and modern growth marketing strategies.',
    difficulty: 'Beginner'
  }
];

const Home = () => {
  const navigate = useNavigate();
  const apiUrl = (import.meta.env.VITE_API_URL || 'https://next-gen-3v3l.onrender.com').replace(/\/+$/, '');

  const [user, setUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem('user');
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  });

  const [courses, setCourses] = useState([]);
  const [enrolledCourseProgress, setEnrolledCourseProgress] = useState(0);
  const [reviewsList, setReviewsList] = useState([]);
  const [liveClass, setLiveClass] = useState(null);
  const [liveClassStatus, setLiveClassStatus] = useState('upcoming'); // 'upcoming' | 'live'
  const [timeRemaining, setTimeRemaining] = useState('');
  
  // Custom access modal state
  const [accessModal, setAccessModal] = useState({
    show: false,
    courseTitle: '',
    hasAccess: false,
    courseId: null
  });

  // Refresh user profile
  const refreshUserProfile = async () => {
    const token = localStorage.getItem('token');
    if (!token) return null;
    try {
      const profileRes = await axios.get(`${apiUrl}/api/auth/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      localStorage.setItem('user', JSON.stringify(profileRes.data));
      setUser(profileRes.data);
      return profileRes.data;
    } catch (err) {
      console.error('Error refreshing profile on homepage:', err);
      return null;
    }
  };

  const fetchLiveClasses = async (courseId) => {
    try {
      const endpoint = courseId 
        ? `${apiUrl}/api/courses/${courseId}/live-classes`
        : `${apiUrl}/api/live-classes`;
      const res = await axios.get(endpoint);
      const classes = res.data || [];
      
      // Filter out classes that ended (older than 2 hours) or are completed
      const activeClasses = classes.filter(lc => {
        if (lc.status === 'completed') return false;
        const classTime = new Date(lc.class_date).getTime();
        const twoHours = 2 * 60 * 60 * 1000;
        return classTime + twoHours > Date.now();
      });

      // Sort by class_date ascending
      activeClasses.sort((a, b) => new Date(a.class_date) - new Date(b.class_date));

      if (activeClasses.length > 0) {
        setLiveClass(activeClasses[0]);
      } else {
        setLiveClass(null);
      }
    } catch (err) {
      console.error('Error fetching live classes for homepage:', err);
    }
  };

  const fetchEnrolledCourseProgress = async (courseId, token) => {
    if (!courseId) return;
    try {
      // 1. Fetch course details
      const courseRes = await axios.get(`${apiUrl}/api/courses/${courseId}`);
      const courseDetails = courseRes.data;
      
      // 2. Fetch API progress
      let completedSubtopics = [];
      let codingAttempts = [];
      if (token) {
        try {
          const subtopicsProgressRes = await axios.get(`${apiUrl}/api/subtopics/completed`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          completedSubtopics = subtopicsProgressRes.data || [];
        } catch (sErr) {}

        try {
          const attemptsRes = await axios.get(`${apiUrl}/api/coding-practices/attempts`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          codingAttempts = (attemptsRes.data || []).map(a => `cp-${a.practice_id}`);
        } catch (cpErr) {}
      }

      // 3. Get virtual progress from localStorage
      let virtualCompletedIds = [];
      try {
        const storedUser = JSON.parse(localStorage.getItem('user'));
        if (storedUser?.id) {
          const stored = localStorage.getItem(`completed_virtual_${storedUser.id}`);
          virtualCompletedIds = stored ? JSON.parse(stored) : [];
        }
      } catch {}

      // 4. Calculate progress percentage
      const modules = courseDetails.modules || [];
      let totalTopics = 0;
      let completedTopics = 0;

      modules.forEach(mod => {

        // Live Classes
        if (mod.live_classes) {
          mod.live_classes.forEach(lc => {
            totalTopics++;
            if (virtualCompletedIds.includes(`live-${lc.id}`)) {
              completedTopics++;
            }
          });
        }
        // Materials
        if (mod.materials) {
          mod.materials.forEach(mat => {
            totalTopics++;
            if (virtualCompletedIds.includes(`mat-${mat.id}`)) {
              completedTopics++;
            }
          });
        }
        // Assessments
        if (mod.assessments) {
          mod.assessments.forEach(ass => {
            totalTopics++;
            if (virtualCompletedIds.includes(`ass-${ass.id}`)) {
              completedTopics++;
            }
          });
        }
        // Coding Practices
        if (mod.coding_practices) {
          mod.coding_practices.forEach(cp => {
            totalTopics++;
            if (codingAttempts.includes(`cp-${cp.id}`) || virtualCompletedIds.includes(`cp-${cp.id}`)) {
              completedTopics++;
            }
          });
        }
      });

      if (totalTopics === 0) {
        setEnrolledCourseProgress(0);
      } else {
        setEnrolledCourseProgress(Math.round((completedTopics / totalTopics) * 100));
      }
    } catch (err) {
      console.warn('Could not calculate real-time progress via API, checking local storage fallback...', err);
      try {
        const storedUser = JSON.parse(localStorage.getItem('user'));
        if (storedUser?.id) {
          const storedProgress = localStorage.getItem(`offline_progress_${storedUser.id}_${courseId}`);
          setEnrolledCourseProgress(storedProgress ? parseInt(storedProgress) : 0);
        }
      } catch {}
    }
  };

  useEffect(() => {
    const init = async () => {
      const latestUser = await refreshUserProfile();
      const token = localStorage.getItem('token');
      
      let fetchedCourses = [];
      try {
        const res = await axios.get(`${apiUrl}/api/courses`);
        if (res.data && res.data.length > 0) {
          fetchedCourses = res.data;
        } else {
          fetchedCourses = fallbackCourses;
        }
      } catch (err) {
        console.error('Error fetching courses on homepage, using fallbacks:', err);
        fetchedCourses = fallbackCourses;
      }
      setCourses(fetchedCourses);

      const currentUser = latestUser || JSON.parse(localStorage.getItem('user') || '{}');
      if (currentUser && currentUser.course_id) {
        await fetchEnrolledCourseProgress(currentUser.course_id, token);
        await fetchLiveClasses(currentUser.course_id);
      } else {
        await fetchLiveClasses();
      }

      // Fetch reviews
      try {
        const reviewsRes = await axios.get(`${apiUrl}/api/reviews`);
        if (reviewsRes.data && reviewsRes.data.length > 0) {
          setReviewsList(reviewsRes.data);
        } else {
          setReviewsList(reviews);
        }
      } catch (err) {
        console.error('Error fetching reviews on homepage:', err);
        setReviewsList(reviews);
      }
    };
    init();
  }, []);

  useEffect(() => {
    if (!liveClass) return;

    const updateStatus = () => {
      const now = Date.now();
      const classTime = new Date(liveClass.class_date).getTime();
      const twoHours = 2 * 60 * 60 * 1000;

      if (now >= classTime && now <= classTime + twoHours) {
        setLiveClassStatus('live');
        setTimeRemaining('');
      } else if (now < classTime) {
        setLiveClassStatus('upcoming');
        
        // Calculate remaining time
        const diffMs = classTime - now;
        const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
        const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        const diffSecs = Math.floor((diffMs % (1000 * 60)) / 1000);

        if (diffHrs > 24) {
          const days = Math.floor(diffHrs / 24);
          setTimeRemaining(`Starts in ${days}d ${diffHrs % 24}h`);
        } else if (diffHrs > 0) {
          setTimeRemaining(`Starts in ${diffHrs}h ${diffMins}m`);
        } else {
          setTimeRemaining(`Starts in ${diffMins}m ${diffSecs}s`);
        }
      } else {
        // Older than 2 hours - reload
        const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
        if (currentUser && currentUser.course_id) {
          fetchLiveClasses(currentUser.course_id);
        } else {
          fetchLiveClasses();
        }
      }
    };

    updateStatus();
    const interval = setInterval(updateStatus, 1000);
    return () => clearInterval(interval);
  }, [liveClass]);

  useEffect(() => {
    const handleAuthChange = () => {
      try {
        const storedUser = localStorage.getItem('user');
        setUser(storedUser ? JSON.parse(storedUser) : null);
      } catch {
        setUser(null);
      }
    };
    window.addEventListener('authChange', handleAuthChange);
    return () => window.removeEventListener('authChange', handleAuthChange);
  }, []);

  const handleExploreTrack = (course) => {
    if (!user) {
      navigate('/login');
      return;
    }

    const hasAccess = user.role === 'admin' || (user.course_id && parseInt(user.course_id) === course.id);

    setAccessModal({
      show: true,
      courseTitle: course.title,
      hasAccess,
      courseId: course.id
    });
  };

  const getCategoryIcon = (category) => {
    const cat = category ? category.toLowerCase() : '';
    if (cat.includes('gen ai') || cat.includes('robot')) return 'bi-robot';
    if (cat.includes('code') || cat.includes('fullstack') || cat.includes('web')) return 'bi-code-slash';
    if (cat.includes('marketing') || cat.includes('mega')) return 'bi-megaphone';
    return 'bi-book';
  };

  return (
    <div>
      {/* Dynamic pulse keyframe animations */}
      <style>{`
        @keyframes pulseGreen {
          0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.4); }
          70% { box-shadow: 0 0 0 15px rgba(16, 185, 129, 0); }
          100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
        }
        @keyframes pulseRed {
          0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4); }
          70% { box-shadow: 0 0 0 15px rgba(239, 68, 68, 0); }
          100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
        }
        @keyframes livePulse {
          0% { transform: scale(0.98); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.5); }
          70% { transform: scale(1); box-shadow: 0 0 0 12px rgba(239, 68, 68, 0); }
          100% { transform: scale(0.98); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
        }
        @keyframes badgePulse {
          0% { opacity: 1; }
          50% { opacity: 0.5; }
          100% { opacity: 1; }
        }
        .btn-live-pulse {
          animation: livePulse 2s infinite;
          background: linear-gradient(135deg, #ef4444, #dc2626) !important;
          border: none !important;
          color: white !important;
        }
        .live-glow-card {
          border: 2px solid #ef4444 !important;
          box-shadow: 0 10px 25px rgba(239, 68, 68, 0.15) !important;
        }
        .upcoming-glow-card {
          border: 1px solid var(--card-border) !important;
          box-shadow: 0 4px 15px var(--shadow-color) !important;
        }
        .btn-emerald:hover {
          opacity: 0.9;
        }

        /* Marquee styles */
        .reviews-marquee-container {
          overflow: hidden;
          width: 100%;
          display: flex;
          padding: 1.5rem 0;
          position: relative;
          mask-image: linear-gradient(to right, transparent, white 10%, white 90%, transparent);
          -webkit-mask-image: linear-gradient(to right, transparent, white 10%, white 90%, transparent);
        }
        .reviews-marquee-track {
          display: flex;
          width: max-content;
          gap: 1.5rem;
          animation: marquee 65s linear infinite;
        }
        .reviews-marquee-container:hover .reviews-marquee-track {
          animation-play-state: paused;
        }
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>

      {/* Full-width Welcoming Section */}
      <div className="welcome-banner py-5 mb-4">
        <div className="container">
          <div className="row align-items-center g-4">
            <div className="col-md-8 text-center text-md-start">
              <h1 className="display-5 fw-bold mb-2">Welcome Back, {user ? user.name : 'NextGenian'}! 👋</h1>
              <p className="lead text-secondary mb-0">
                Ready to level up your GenAI skills today? Let's pick up where you left off.
              </p>
              <hr className="my-4 border-secondary opacity-25" style={{ maxWidth: '400px' }} />
              <div className="d-flex align-items-center gap-2 justify-content-center justify-content-md-start text-primary fw-bold">
                <i className="bi bi-clock-history"></i>
                <span>Next up: Building Your First AI Agent (2 hours remaining)</span>
              </div>
            </div>
            
            <div className="col-md-4 d-flex justify-content-center">
              {/* Waving Animated Character SVG */}
              <svg width="150" height="150" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="50" fill="var(--primary-color)" fillOpacity="0.15" />
                <circle cx="60" cy="50" r="23" fill="#fce0d6" stroke="var(--dark-color)" strokeWidth="2.5" />
                <path d="M37 42 C35 30, 85 30, 83 42 C78 28, 42 28, 37 42 Z" fill="var(--dark-color)" stroke="var(--dark-color)" strokeWidth="2" />
                <path d="M37 42 Q30 32, 45 32 Q60 26, 75 32 Q90 32, 83 42" fill="var(--dark-color)" stroke="var(--dark-color)" strokeWidth="2" />
                <circle cx="50" cy="48" r="8" fill="none" stroke="var(--dark-color)" strokeWidth="2" />
                <circle cx="70" cy="48" r="8" fill="none" stroke="var(--dark-color)" strokeWidth="2" />
                <line x1="58" y1="48" x2="62" y2="48" stroke="var(--dark-color)" strokeWidth="2" />
                <line x1="42" y1="48" x2="35" y2="46" stroke="var(--dark-color)" strokeWidth="2" />
                <line x1="78" y1="48" x2="85" y2="46" stroke="var(--dark-color)" strokeWidth="2" />
                <circle cx="50" cy="48" r="2" fill="var(--dark-color)" />
                <circle cx="70" cy="48" r="2" fill="var(--dark-color)" />
                <path d="M55 59 Q60 64, 65 59" fill="none" stroke="var(--dark-color)" strokeWidth="2" strokeLinecap="round" />
                <path d="M30 100 C30 83, 90 83, 90 100 Z" fill="var(--dark-color)" stroke="var(--dark-color)" strokeWidth="2.5" />
                <path d="M48 83 L48 88 L72 88 L72 83 Z" fill="#fce0d6" />
                <path d="M48 83 C52 87, 68 87, 72 83" fill="none" stroke="var(--dark-color)" strokeWidth="2" />
                <g className="waving-arm">
                  <path d="M22 83 C20 75, 30 73, 33 80 Z" fill="var(--dark-color)" />
                  <path d="M23 80 L14 55 C13 53, 20 50, 22 55 L29 77 Z" fill="#fce0d6" stroke="var(--dark-color)" strokeWidth="2" />
                  <path d="M14 55 C9 53, 6 44, 11 41 C15 39, 20 46, 21 51 Z" fill="#fce0d6" stroke="var(--dark-color)" strokeWidth="2" />
                  <path d="M9 44 C7 39, 11 36, 14 40" fill="none" stroke="var(--dark-color)" strokeWidth="1.5" />
                  <path d="M12 43 C11 37, 15 35, 17 39" fill="none" stroke="var(--dark-color)" strokeWidth="1.5" />
                  <path d="M14 44 C14 39, 18 37, 19 42" fill="none" stroke="var(--dark-color)" strokeWidth="1.5" />
                </g>
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Container for main content */}
      <div className="container py-4 mb-5 pb-5">
        
        {/* Dynamic Live Class Alert */}
        {liveClass && (
          <div className="mb-5">
            <div className={`card rounded-4 overflow-hidden ${liveClassStatus === 'live' ? 'live-glow-card' : 'upcoming-glow-card'}`} style={{
              background: 'var(--bg-card)',
              transition: 'all 0.4s ease'
            }}>
              <div className="card-body p-4">
                <div className="row align-items-center g-4 text-center text-md-start">
                  <div className="col-md-8">
                    <div className="d-flex align-items-center justify-content-center justify-content-md-start gap-2 mb-3">
                      {liveClassStatus === 'live' ? (
                        <span className="badge bg-danger rounded-pill px-3 py-1.5 d-inline-flex align-items-center gap-1.5 text-white" style={{ fontSize: '0.8rem', fontWeight: '700', animation: 'badgePulse 1.5s infinite' }}>
                          <span className="rounded-circle bg-white" style={{ width: '8px', height: '8px', display: 'inline-block' }}></span>
                          LIVE NOW
                        </span>
                      ) : (
                        <span className="badge bg-warning text-dark rounded-pill px-3 py-1.5 fw-bold" style={{ fontSize: '0.8rem' }}>
                          UPCOMING LIVE CLASS
                        </span>
                      )}
                      <span className="text-muted small fw-semibold">
                        <i className="bi bi-calendar-event me-1"></i>
                        {new Date(liveClass.class_date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                    
                    <h3 className="fw-bold mb-2 text-dark">{liveClass.title}</h3>
                    
                    <div className="d-flex flex-wrap align-items-center justify-content-center justify-content-md-start gap-3 text-muted small mt-2">
                      <span><i className="bi bi-clock me-1.5 text-primary"></i>{new Date(liveClass.class_date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</span>
                      {liveClassStatus === 'upcoming' && timeRemaining && (
                        <span className="text-warning fw-bold"><i className="bi bi-hourglass-split me-1"></i>{timeRemaining}</span>
                      )}
                    </div>
                  </div>
                  
                  <div className="col-md-4 text-center text-md-end">
                    {liveClassStatus === 'live' ? (
                      <button 
                        onClick={() => navigate(`/course-detail/${liveClass.course_id}/${liveClass.module_id}/live-${liveClass.id}`)}
                        className="btn btn-live-pulse btn-lg px-4 py-2.5 rounded-pill fw-bold text-white d-inline-flex align-items-center gap-2"
                      >
                        <i className="bi bi-camera-video-fill"></i>
                        Join Live Class Now
                      </button>
                    ) : (
                      <button 
                        disabled 
                        className="btn btn-outline-secondary btn-lg px-4 py-2.5 rounded-pill fw-bold d-inline-flex align-items-center gap-2"
                        style={{ cursor: 'not-allowed' }}
                      >
                        <i className="bi bi-camera-video-off"></i>
                        Link Unlocks at {new Date(liveClass.class_date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main Courses Section */}
        <div className="mb-5">
          <h2 className="fw-bold mb-4">Your Learning Tracks</h2>
          <div className="row g-4">
            {courses.length === 0 ? (
              <div className="text-center py-5 w-100">
                <div className="spinner-border text-primary mb-3" role="status"></div>
                <p className="text-muted small">Loading learning tracks...</p>
              </div>
            ) : (
              courses.map(course => {
                const isAssigned = user && parseInt(user.course_id) === course.id;
                const hasAccess = user ? (user.role === 'admin' || (user.course_id && isAssigned)) : false;

                if (isAssigned) {
                  return (
                    <div className="col-lg-4 col-md-6" key={course.id}>
                      <div 
                        className="card hover-card h-100 border-primary border-2 shadow-sm cursor-pointer" 
                        style={{ background: 'linear-gradient(135deg, rgba(var(--bs-primary-rgb), 0.08) 0%, var(--bg-card) 100%)' }}
                        onClick={() => handleExploreTrack(course)}
                      >
                        <div className="card-body p-4 d-flex flex-column justify-content-between">
                          <div>
                            <div className="d-flex align-items-center gap-3 mb-3">
                              <div className="bg-primary rounded p-3 d-flex align-items-center justify-content-center" style={{ color: 'var(--primary-contrast)' }}>
                                <i className={`bi ${getCategoryIcon(course.category)} fs-3`}></i>
                              </div>
                              <div>
                                <span className="badge bg-primary mb-1">Enrolled Track</span>
                                <h5 className="fw-bold mb-0">{course.title}</h5>
                              </div>
                            </div>
                            <p className="text-secondary small">{course.description}</p>
                          </div>
                          
                          <div>
                            <div className="progress mt-4" style={{ height: '8px' }}>
                              <div className="progress-bar bg-primary rounded-pill" style={{ width: `${enrolledCourseProgress}%` }}></div>
                            </div>
                            <div className="d-flex justify-content-between mt-2 small fw-bold">
                              <span>Progress</span>
                              <span className="text-primary">{enrolledCourseProgress}%</span>
                            </div>
                            <button 
                              className="btn btn-primary btn-sm mt-3 w-100 fw-bold"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleExploreTrack(course);
                              }}
                            >
                              Explore Track
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                } else {
                  return (
                    <div className="col-lg-4 col-md-6" key={course.id}>
                      <div 
                        className="card hover-card h-100 border-0 shadow-sm bg-white cursor-pointer"
                        onClick={() => handleExploreTrack(course)}
                      >
                        <div className="card-body p-4 d-flex flex-column justify-content-between">
                          <div>
                            <div className="d-flex align-items-center gap-3 mb-3">
                              <div className="bg-dark text-white rounded p-3 d-flex align-items-center justify-content-center">
                                <i className={`bi ${getCategoryIcon(course.category)} fs-3`}></i>
                              </div>
                              <div>
                                {user && !user.course_id && (
                                  <span className="badge bg-success mb-1">Available Track</span>
                                )}
                                <h5 className="fw-bold mb-0">{course.title}</h5>
                              </div>
                            </div>
                            <p className="text-secondary small">{course.description}</p>
                          </div>
                          
                          <button 
                            className={`btn ${hasAccess ? 'btn-outline-primary' : 'btn-outline-dark'} btn-sm mt-3 w-100 fw-bold d-flex align-items-center justify-content-center gap-1.5`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleExploreTrack(course);
                            }}
                          >
                            {!hasAccess && <i className="bi bi-lock-fill small"></i>}
                            Explore Track
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                }
              })
            )}
          </div>
        </div>

        {/* Student Reviews Section (Auto-scrolling marquee track) */}
        <div className="mb-5 mt-5">
          <h2 className="fw-bold mb-4 text-center">What Our Students Say</h2>
          
          <div className="reviews-marquee-container">
            <div className="reviews-marquee-track">
              {/* Duplicate the array to allow seamless scrolling loop */}
              {[...reviewsList, ...reviewsList].map((review, idx) => (
                <div 
                  className="card hover-card border-0 shadow-sm p-4" 
                  key={`${review.id}-${idx}`}
                  style={{ 
                    borderRadius: '15px', 
                    background: 'var(--bg-card)', 
                    width: '360px', 
                    flexShrink: 0 
                  }}
                >
                  <div className="card-body text-center d-flex flex-column justify-content-between h-100 p-0">
                    <div>
                      <img 
                        src={review.avatar} 
                        alt={review.name} 
                        className="rounded-circle mb-3 border border-2 border-primary" 
                        style={{ width: '70px', height: '70px', objectFit: 'cover' }} 
                      />
                      <div className="d-flex align-items-center justify-content-center gap-2 mb-1">
                        <h6 className="fw-bold mb-0">{review.name}</h6>
                        {review.linkedin_url && (
                          <a 
                            href={review.linkedin_url} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="text-primary hover-opacity"
                            title={`Connect with ${review.name} on LinkedIn`}
                            style={{ color: '#0a66c2', fontSize: '1.1rem', verticalAlign: 'middle' }}
                          >
                            <i className="bi bi-linkedin"></i>
                          </a>
                        )}
                      </div>
                      <p className="text-primary small mb-3">{review.role}</p>
                      <div className="mb-3 text-warning" style={{ fontSize: '0.85rem' }}>
                        {[...Array(review.rating)].map((_, i) => (
                          <i key={i} className="bi bi-star-fill me-1"></i>
                        ))}
                        {[...Array(5 - review.rating)].map((_, i) => (
                          <i key={i} className="bi bi-star me-1"></i>
                        ))}
                      </div>
                    </div>
                    <p className="text-secondary fst-italic mb-0 small text-muted">"{review.comment}"</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* Access Control Pop-up Modal */}
      {accessModal.show && (
        <div 
          className="modal fade show d-block" 
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(8px)', zIndex: 1060 }}
          tabIndex="-1"
          role="dialog"
        >
          <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: '460px' }}>
            <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden" style={{ background: 'var(--bg-card)' }}>
              
              {/* Premium Top Bar Color Indicator */}
              <div 
                className="w-100" 
                style={{ 
                  height: '6px', 
                  background: accessModal.hasAccess 
                    ? 'linear-gradient(90deg, #10b981 0%, #059669 100%)' // Emerald for access granted
                    : 'linear-gradient(90deg, #ef4444 0%, #dc2626 100%)' // Crimson for access restricted
                }}
              />

              <div className="modal-body p-4 text-center">
                {/* Close Button */}
                <div className="d-flex justify-content-end mb-2">
                  <button 
                    type="button" 
                    className="btn-close" 
                    onClick={() => setAccessModal({ ...accessModal, show: false })}
                    aria-label="Close"
                  ></button>
                </div>

                {/* Dynamic Icon with Pulse Animations */}
                <div className="mb-4 d-flex justify-content-center">
                  {accessModal.hasAccess ? (
                    <div 
                      className="d-flex align-items-center justify-content-center rounded-circle shadow-sm"
                      style={{ 
                        width: '80px', 
                        height: '80px', 
                        backgroundColor: 'rgba(16, 185, 129, 0.12)',
                        color: '#10b981',
                        border: '2px solid rgba(16, 185, 129, 0.25)',
                        animation: 'pulseGreen 2s infinite'
                      }}
                    >
                      <i className="bi bi-shield-check fs-1"></i>
                    </div>
                  ) : (
                    <div 
                      className="d-flex align-items-center justify-content-center rounded-circle shadow-sm"
                      style={{ 
                        width: '80px', 
                        height: '80px', 
                        backgroundColor: 'rgba(239, 68, 68, 0.12)',
                        color: '#ef4444',
                        border: '2px solid rgba(239, 68, 68, 0.25)',
                        animation: 'pulseRed 2s infinite'
                      }}
                    >
                      <i className="bi bi-lock-fill fs-1"></i>
                    </div>
                  )}
                </div>

                {/* Content */}
                <h4 className="fw-bold text-dark mb-2">
                  {accessModal.hasAccess ? 'Access Granted! 🚀' : 'Access Restricted 🔒'}
                </h4>
                <p className="text-muted small px-3 mb-4">
                  {accessModal.hasAccess 
                    ? `Great news! You have full access credentials for the "${accessModal.courseTitle}" track. Ready to jump in?`
                    : `You are not enrolled in the "${accessModal.courseTitle}" track. Please get in touch with an administrator or instructor to unlock access.`
                  }
                </p>

                {/* Actions */}
                <div className="d-flex flex-column gap-2 px-3">
                  {accessModal.hasAccess ? (
                    <button 
                      onClick={() => {
                        setAccessModal({ ...accessModal, show: false });
                        navigate(`/courses?courseId=${accessModal.courseId}`);
                      }}
                      className="btn btn-emerald w-100 py-2.5 fw-bold text-white rounded-3 border-0 shadow-sm transition-all"
                      style={{ background: '#10b981' }}
                    >
                      Open Learning Journey <i className="bi bi-arrow-right ms-1"></i>
                    </button>
                  ) : (
                    <button 
                      onClick={() => setAccessModal({ ...accessModal, show: false })}
                      className="btn btn-danger w-100 py-2.5 fw-bold text-white rounded-3 border-0 shadow-sm transition-all"
                      style={{ background: '#ef4444' }}
                    >
                      Acknowledge & Close
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;
