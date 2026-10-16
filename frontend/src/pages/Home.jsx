import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { reviews } from '../data/dummyData';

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
  const [yesterdayClass, setYesterdayClass] = useState(null);
  const [todayClass, setTodayClass] = useState(null);
  const [upcomingClass, setUpcomingClass] = useState(null);
  const [todayLiveStatus, setTodayLiveStatus] = useState('upcoming'); // 'upcoming' | 'live'
  const [timeRemainingToday, setTimeRemainingToday] = useState('');
  const [timeRemainingUpcoming, setTimeRemainingUpcoming] = useState('');
  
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
      let classes = [];
      if (courseId) {
        try {
          const res = await axios.get(`${apiUrl}/api/courses/${courseId}/live-classes`);
          if (res.data && res.data.length > 0) {
            classes = res.data;
          }
        } catch (cErr) {
          console.warn('Error fetching course specific live classes:', cErr);
        }
      }
      
      if (classes.length === 0) {
        const res = await axios.get(`${apiUrl}/api/live-classes`);
        classes = res.data || [];
      }
      
      const now = Date.now();
      const twoHours = 2 * 60 * 60 * 1000;
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayEnd = new Date();
      todayEnd.setHours(23, 59, 59, 999);

      // 1. Explicitly Completed classes from Admin Panel (sorted by latest ID/creation)
      const explicitlyCompleted = classes.filter(c => c.status === 'completed');
      explicitlyCompleted.sort((a, b) => (b.id || 0) - (a.id || 0));

      // Past classes by time (older than now + 2 hours)
      const pastByTime = classes.filter(c => new Date(c.class_date).getTime() + twoHours < now && c.status !== 'completed');
      pastByTime.sort((a, b) => new Date(b.class_date) - new Date(a.class_date));

      let yClass = explicitlyCompleted.length > 0 ? explicitlyCompleted[0] : (pastByTime.length > 0 ? pastByTime[0] : null);

      // 2. Active or upcoming classes
      const futureList = classes.filter(c => {
        const cTime = new Date(c.class_date).getTime();
        return c.status !== 'completed' && cTime + twoHours >= now;
      });
      // Sort upcoming classes ascending by date (nearest first)
      futureList.sort((a, b) => new Date(a.class_date) - new Date(b.class_date));

      // Find Today's class (or currently live)
      const todayMatches = futureList.filter(c => {
        const cTime = new Date(c.class_date).getTime();
        return (cTime >= todayStart.getTime() && cTime <= todayEnd.getTime()) || (now >= cTime && now <= cTime + twoHours);
      });

      let tClass = todayMatches.length > 0 ? todayMatches[0] : (futureList.length > 0 ? futureList[0] : null);
      let uClass = null;
      if (tClass) {
        uClass = futureList.find(c => c.id !== tClass.id) || null;
      } else if (futureList.length > 1) {
        uClass = futureList[1];
      }

      // Quality sample fallbacks so the 3 square cards are rich & interactive
      if (!yClass) {
        yClass = {
          id: 'prev-1',
          title: 'Sequence of Instructions',
          class_date: new Date(now - 24 * 60 * 60 * 1000).toISOString(),
          status: 'completed',
          recording_link: '#',
          isSample: true
        };
      }

      if (!tClass) {
        tClass = {
          id: 'today-1',
          title: 'Live AI Masterclass: Building Autonomous Agents & LLMs',
          class_date: new Date(now + 4 * 60 * 60 * 1000).toISOString(),
          status: 'upcoming',
          meeting_link: 'https://meet.google.com',
          isSample: true
        };
      }

      if (!uClass) {
        uClass = {
          id: 'up-1',
          title: 'Introduction to CSS | Part 1',
          class_date: new Date(now + 3 * 24 * 60 * 60 * 1000).toISOString(),
          status: 'upcoming',
          meeting_link: 'https://meet.google.com',
          isSample: true
        };
      }

      setYesterdayClass(yClass);
      setTodayClass(tClass);
      setUpcomingClass(uClass);
    } catch (err) {
      console.error('Error fetching live classes for homepage:', err);
      // Fallback cards
      setYesterdayClass({
        id: 'prev-1',
        title: 'Sequence of Instructions',
        class_date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        status: 'completed',
        recording_link: '#'
      });
      setTodayClass({
        id: 'today-1',
        title: 'Live AI Masterclass: Building Autonomous Agents & LLMs',
        class_date: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
        status: 'upcoming',
        meeting_link: 'https://meet.google.com'
      });
      setUpcomingClass({
        id: 'up-1',
        title: 'Introduction to CSS | Part 1',
        class_date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        status: 'upcoming',
        meeting_link: 'https://meet.google.com'
      });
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
        if (res.data && Array.isArray(res.data)) {
          fetchedCourses = res.data;
        }
      } catch (err) {
        console.error('Error fetching courses on homepage:', err);
        fetchedCourses = [];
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
    const updateCountdown = () => {
      const now = Date.now();
      const twoHours = 2 * 60 * 60 * 1000;

      if (todayClass?.class_date) {
        const classTime = new Date(todayClass.class_date).getTime();
        if (now >= classTime && now <= classTime + twoHours) {
          setTodayLiveStatus('live');
          setTimeRemainingToday('');
        } else if (now < classTime) {
          setTodayLiveStatus('upcoming');
          const diffMs = classTime - now;
          const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
          const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
          const diffSecs = Math.floor((diffMs % (1000 * 60)) / 1000);
          if (diffHrs > 24) {
            setTimeRemainingToday(`Starts in ${Math.floor(diffHrs / 24)}d ${diffHrs % 24}h`);
          } else if (diffHrs > 0) {
            setTimeRemainingToday(`Starts in ${diffHrs}h ${diffMins}m`);
          } else {
            setTimeRemainingToday(`Starts in ${diffMins}m ${diffSecs}s`);
          }
        } else {
          setTodayLiveStatus('completed');
          setTimeRemainingToday('');
        }
      }

      if (upcomingClass?.class_date) {
        const upTime = new Date(upcomingClass.class_date).getTime();
        if (upTime > now) {
          const diffMs = upTime - now;
          const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
          const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
          if (diffHrs > 24) {
            setTimeRemainingUpcoming(`Starts in ${Math.floor(diffHrs / 24)}d ${diffHrs % 24}h`);
          } else if (diffHrs > 0) {
            setTimeRemainingUpcoming(`Starts in ${diffHrs}h ${diffMins}m`);
          } else {
            setTimeRemainingUpcoming(`Starts in ${diffMins}m`);
          }
        } else {
          setTimeRemainingUpcoming('');
        }
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [todayClass, upcomingClass]);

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

  const handleOpenClass = (cls) => {
    if (!cls) return;
    if (cls.recording_link && cls.recording_link !== '#' && cls.recording_link.startsWith('http')) {
      window.open(cls.recording_link, '_blank');
      return;
    }
    if (!user) {
      navigate('/login');
      return;
    }
    if (cls.meeting_link && todayLiveStatus === 'live' && cls.id === todayClass?.id) {
      if (cls.course_id && cls.module_id) {
        navigate(`/course-detail/${cls.course_id}/${cls.module_id}/live-${cls.id}`);
      } else {
        window.open(cls.meeting_link, '_blank');
      }
      return;
    }
    if (cls.course_id && cls.module_id) {
      navigate(`/course-detail/${cls.course_id}/${cls.module_id}/live-${cls.id}`);
    } else {
      navigate('/my-journey');
    }
  };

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

        /* Square Box Classes Styling with subtle dark/rich tone, attractive shape & refined shadow */
        .class-box-card {
          border-radius: 22px;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          height: 100%;
          min-height: 250px;
          position: relative;
          overflow: hidden;
          background: var(--bg-card);
          border: 1px solid var(--card-border);
          box-shadow: 0 4px 18px -3px var(--shadow-color);
        }

        [data-theme='light'] .class-box-card {
          background: linear-gradient(145deg, #f8fafc 0%, #f1f5f9 100%) !important;
          border: 1px solid #cbd5e1 !important;
          box-shadow: 0 6px 22px -4px rgba(15, 23, 42, 0.08), 0 2px 6px -1px rgba(15, 23, 42, 0.04) !important;
        }

        [data-theme='dark'] .class-box-card {
          background: linear-gradient(145deg, #1e293b 0%, #0f172a 100%) !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
          box-shadow: 0 8px 26px -4px rgba(0, 0, 0, 0.5) !important;
        }

        .class-box-card:hover {
          transform: translateY(-4px);
        }

        [data-theme='light'] .class-box-card:hover {
          box-shadow: 0 14px 30px -4px rgba(15, 23, 42, 0.14) !important;
        }

        [data-theme='dark'] .class-box-card {
          background: linear-gradient(145deg, #18181b 0%, #111115 100%) !important;
          border: 1px solid rgba(255, 255, 255, 0.08) !important;
          box-shadow: 0 8px 30px -4px rgba(0, 0, 0, 0.6) !important;
        }

        [data-theme='dark'] .class-box-card:hover {
          box-shadow: 0 16px 36px -4px rgba(0, 0, 0, 0.75) !important;
          border-color: rgba(250, 204, 21, 0.25) !important;
        }

        .class-box-yesterday {
          border-top: 4px solid #10b981 !important;
        }

        [data-theme='dark'] .class-box-yesterday {
          box-shadow: 0 8px 28px -4px rgba(16, 185, 129, 0.12), 0 4px 12px rgba(0, 0, 0, 0.5) !important;
        }

        .class-box-today {
          border-top: 4px solid #facc15 !important;
        }

        [data-theme='dark'] .class-box-today {
          box-shadow: 0 8px 30px -4px rgba(250, 204, 21, 0.18), 0 4px 12px rgba(0, 0, 0, 0.5) !important;
        }

        .class-box-today-glow {
          border-top: 4px solid #facc15 !important;
          box-shadow: 0 8px 26px -2px rgba(250, 204, 21, 0.22), 0 4px 14px -3px var(--shadow-color) !important;
        }

        .class-box-live-glow {
          border: 2px solid #ef4444 !important;
          border-top: 4px solid #ef4444 !important;
          box-shadow: 0 10px 30px rgba(239, 68, 68, 0.28) !important;
        }

        .class-box-upcoming {
          border-top: 4px solid #3b82f6 !important;
        }

        [data-theme='dark'] .class-box-upcoming {
          box-shadow: 0 8px 28px -4px rgba(59, 130, 246, 0.12), 0 4px 12px rgba(0, 0, 0, 0.5) !important;
        }

        .class-box-btn-watch {
          background: rgba(16, 185, 129, 0.1) !important;
          color: #10b981 !important;
          border: 1px solid rgba(16, 185, 129, 0.35) !important;
          transition: all 0.2s ease;
        }
        .class-box-btn-watch:hover {
          background: #10b981 !important;
          color: #ffffff !important;
          box-shadow: 0 4px 14px rgba(16, 185, 129, 0.35) !important;
        }

        [data-theme='light'] .class-box-btn-watch {
          background: #ffffff !important;
          color: #059669 !important;
          border: 1px solid rgba(16, 185, 129, 0.4) !important;
        }

        .text-truncate-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        @keyframes waveHand {
          0%, 100% { transform: rotate(0deg); }
          20% { transform: rotate(-16deg); }
          40% { transform: rotate(14deg); }
          60% { transform: rotate(-12deg); }
          80% { transform: rotate(8deg); }
        }

        @keyframes floatBadge1 {
          0%, 100% { transform: translateY(0) rotate(-4deg); }
          50% { transform: translateY(-7px) rotate(4deg); }
        }

        @keyframes floatBadge2 {
          0%, 100% { transform: translateY(0) rotate(4deg); }
          50% { transform: translateY(-8px) rotate(-4deg); }
        }

        .avatar-waving-arm {
          transform-origin: 26px 74px;
          animation: waveHand 2.2s ease-in-out infinite;
        }

        .floating-tech-badge-1 {
          animation: floatBadge1 3.5s ease-in-out infinite;
        }

        .floating-tech-badge-2 {
          animation: floatBadge2 4s ease-in-out infinite;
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
      <div className="welcome-banner py-4 py-md-5 mb-4 position-relative overflow-hidden">
        <div className="container position-relative" style={{ zIndex: 2 }}>
          <div className="row align-items-center g-4">
            <div className="col-md-8 text-center text-md-start">
              <div className="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill mb-3" style={{
                background: 'rgba(250, 204, 21, 0.18)',
                border: '1px solid rgba(250, 204, 21, 0.4)',
                fontSize: '12.5px',
                fontWeight: '600',
                color: 'var(--text-primary)'
              }}>
                <span className="rounded-circle" style={{ width: '7px', height: '7px', background: '#eab308', display: 'inline-block' }}></span>
                <span>AI-Powered Learning Workspace</span>
              </div>

              <h1 className="display-5 fw-extrabold mb-2 text-dark" style={{ fontWeight: 800 }}>
                Welcome Back, {user ? user.name : 'NextGenian'}! 👋
              </h1>
              <p className="lead text-secondary mb-0" style={{ fontSize: '1.05rem', maxWidth: '580px', fontWeight: 500, lineHeight: 1.6 }}>
                Ready to level up your GenAI skills today? Let's pick up right where you left off.
              </p>
            </div>
            
            <div className="col-md-4 d-flex justify-content-center">
              {/* Modern Tech Developer Mascot with Ambient Backdrop */}
              <div className="position-relative d-flex align-items-center justify-content-center" style={{ width: '180px', height: '170px' }}>
                {/* Ambient Soft Glow that blends seamlessly in dark & light mode */}
                <div className="position-absolute rounded-circle" style={{
                  width: '210px',
                  height: '210px',
                  background: 'radial-gradient(circle, rgba(250, 204, 21, 0.18) 0%, rgba(250, 204, 21, 0.04) 50%, transparent 75%)',
                  filter: 'blur(20px)',
                  zIndex: 0
                }} />

                {/* Floating Tech Badges */}
                <div className="position-absolute floating-tech-badge-1" style={{ top: '6px', left: '-10px', zIndex: 3 }}>
                  <span className="badge rounded-pill shadow-sm" style={{ 
                    background: 'rgba(250, 204, 21, 0.18)', 
                    color: '#facc15', 
                    border: '1px solid rgba(250, 204, 21, 0.4)',
                    backdropFilter: 'blur(6px)',
                    fontSize: '11px',
                    fontWeight: 700
                  }}>
                    &lt;/&gt;
                  </span>
                </div>

                <div className="position-absolute floating-tech-badge-2" style={{ top: '22px', right: '-12px', zIndex: 3 }}>
                  <span className="badge rounded-pill shadow-sm" style={{ 
                    background: 'rgba(16, 185, 129, 0.18)', 
                    color: '#10b981', 
                    border: '1px solid rgba(16, 185, 129, 0.4)',
                    backdropFilter: 'blur(6px)',
                    fontSize: '11px',
                    fontWeight: 700
                  }}>
                    &#123; AI &#125;
                  </span>
                </div>

                {/* SVG Character */}
                <svg width="155" height="155" viewBox="0 0 130 130" style={{ position: 'relative', zIndex: 2 }}>
                  <defs>
                    <linearGradient id="hoodieGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#1e293b" />
                      <stop offset="100%" stopColor="#0f172a" />
                    </linearGradient>
                    <linearGradient id="hairGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#334155" />
                      <stop offset="100%" stopColor="#0f172a" />
                    </linearGradient>
                    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#fde047" />
                      <stop offset="100%" stopColor="#eab308" />
                    </linearGradient>
                    <radialGradient id="faceGrad" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#ffedd5" />
                      <stop offset="100%" stopColor="#fed7aa" />
                    </radialGradient>
                  </defs>

                  {/* Tech Aura Ring behind head */}
                  <circle cx="65" cy="58" r="48" fill="url(#goldGrad)" opacity="0.12" />
                  <circle cx="65" cy="58" r="44" fill="none" stroke="url(#goldGrad)" strokeWidth="1.2" strokeDasharray="4 3" opacity="0.4" />

                  {/* Hoodie Body (Dark obsidian jacket with gold zipper & accents in both modes) */}
                  <path d="M30 114 C30 92, 44 88, 65 88 C86 88, 100 92, 100 114 Z" fill="url(#hoodieGrad)" stroke="#334155" strokeWidth="1.5" />
                  
                  {/* Hoodie Collar & Gold Zipper */}
                  <path d="M52 88 L65 106 L78 88" fill="none" stroke="#475569" strokeWidth="2" />
                  <line x1="65" y1="106" x2="65" y2="114" stroke="url(#goldGrad)" strokeWidth="2.5" strokeLinecap="round" />
                  
                  {/* NextGen Brand Badge on Hoodie */}
                  <circle cx="78" cy="99" r="4" fill="url(#goldGrad)" />
                  <path d="M76 100 L78 97 L80 100" stroke="#0f172a" strokeWidth="1" fill="none" strokeLinecap="round" />

                  {/* Neck */}
                  <path d="M56 80 L56 90 C56 93, 74 93, 74 90 L74 80 Z" fill="#fbcfe8" />

                  {/* Head / Face */}
                  <circle cx="65" cy="56" r="23" fill="url(#faceGrad)" stroke="#fed7aa" strokeWidth="1" />

                  {/* Rosy Cheeks */}
                  <circle cx="51" cy="62" r="3.5" fill="#fca5a5" opacity="0.6" />
                  <circle cx="79" cy="62" r="3.5" fill="#fca5a5" opacity="0.6" />

                  {/* Eyes (Friendly dark expressive eyes with catchlights) */}
                  <circle cx="54" cy="54" r="3" fill="#0f172a" />
                  <circle cx="55" cy="53" r="1" fill="#ffffff" />
                  <circle cx="76" cy="54" r="3" fill="#0f172a" />
                  <circle cx="77" cy="53" r="1" fill="#ffffff" />

                  {/* Smile */}
                  <path d="M60 63 Q65 68, 70 63" fill="none" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />

                  {/* Stylish Gold NextGen Glasses */}
                  <circle cx="54" cy="54" r="8.5" fill="none" stroke="url(#goldGrad)" strokeWidth="2" />
                  <circle cx="76" cy="54" r="8.5" fill="none" stroke="url(#goldGrad)" strokeWidth="2" />
                  <line x1="62.5" y1="54" x2="67.5" y2="54" stroke="url(#goldGrad)" strokeWidth="2" />
                  <line x1="45.5" y1="53" x2="42" y2="52" stroke="url(#goldGrad)" strokeWidth="1.5" />
                  <line x1="84.5" y1="53" x2="88" y2="52" stroke="url(#goldGrad)" strokeWidth="1.5" />

                  {/* Sleek Hair (Styled modern cut with gold streak) */}
                  <path d="M42 48 C40 32, 54 28, 65 28 C78 28, 90 33, 88 48 C85 36, 75 33, 65 33 C55 33, 44 38, 42 48 Z" fill="url(#hairGrad)" />
                  <path d="M42 46 C44 39, 50 36, 56 36 C52 40, 48 44, 46 48 Z" fill="url(#goldGrad)" opacity="0.9" />

                  {/* Left Waving Arm (Cuff + Hand with realistic keyframe wave) */}
                  <g className="avatar-waving-arm">
                    <path d="M26 82 C22 74, 30 70, 34 76 Z" fill="url(#hoodieGrad)" />
                    {/* Gold Sleeve Cuff */}
                    <path d="M20 66 L25 68 L23 71 L18 69 Z" fill="url(#goldGrad)" />
                    {/* Arm */}
                    <path d="M30 76 L20 63 C18 60, 24 57, 26 60 L33 73 Z" fill="url(#faceGrad)" />
                    {/* Hand Palm & Fingers */}
                    <circle cx="18" cy="57" r="5" fill="url(#faceGrad)" />
                    {/* Waving Fingers */}
                    <path d="M14 55 C12 51, 15 48, 17 52" stroke="#fed7aa" strokeWidth="2.5" strokeLinecap="round" />
                    <path d="M17 53 C16 48, 19 46, 21 50" stroke="#fed7aa" strokeWidth="2.5" strokeLinecap="round" />
                    <path d="M20 54 C20 49, 23 48, 24 52" stroke="#fed7aa" strokeWidth="2.5" strokeLinecap="round" />
                    <path d="M14 58 C11 58, 11 61, 14 61" stroke="#fed7aa" strokeWidth="2.5" strokeLinecap="round" />
                  </g>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Container for main content */}
      <div className="container py-2 mb-5 pb-5" style={{ paddingBottom: '110px' }}>
        
        {/* Class Boxes Grid: Yesterday's, Today's & Upcoming Classes in Attractive Square Boxes */}
        <div className="mb-5">
          <div className="row g-3 g-lg-4">
            
            {/* 1. Yesterday's / Completed Class Box */}
            {yesterdayClass && (
              <div className="col-lg-4 col-md-6">
                <div className="class-box-card class-box-yesterday p-4">
                  <div>
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
                      <span className="badge rounded-pill px-2.5 py-1 d-inline-flex align-items-center gap-1.5" style={{ 
                        background: 'rgba(16, 185, 129, 0.15)', 
                        color: '#059669', 
                        border: '1px solid rgba(16, 185, 129, 0.3)', 
                        fontSize: '11px', 
                        fontWeight: '700' 
                      }}>
                        <i className="bi bi-check-circle-fill"></i>
                        COMPLETED
                      </span>
                      <span className="small text-muted fw-semibold" style={{ fontSize: '11.5px' }}>
                        <i className="bi bi-calendar-check me-1 text-emerald"></i>
                        {yesterdayClass.class_date ? (
                          new Date(yesterdayClass.class_date).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric', year: 'numeric' }) + ', ' + new Date(yesterdayClass.class_date).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: true })
                        ) : 'Yesterday'}
                      </span>
                    </div>

                    <div className="d-flex align-items-start gap-3 mb-3">
                      <div className="rounded-4 d-flex align-items-center justify-content-center flex-shrink-0 shadow-sm" style={{ 
                        width: '44px', 
                        height: '44px', 
                        background: 'rgba(16, 185, 129, 0.15)', 
                        color: '#059669' 
                      }}>
                        <i className="bi bi-play-circle-fill fs-5"></i>
                      </div>
                      <div className="flex-grow-1 min-w-0">
                        <span className="text-secondary text-uppercase fw-bold d-block mb-0.5" style={{ fontSize: '10.5px', letterSpacing: '0.05em' }}>Yesterday's Class</span>
                        <h6 className="fw-bold mb-0 text-dark text-truncate-2" style={{ letterSpacing: '-0.01em', lineHeight: 1.35, fontSize: '1rem' }}>
                          {yesterdayClass.title}
                        </h6>
                      </div>
                    </div>

                    <div className="d-flex flex-wrap align-items-center gap-1.5 mb-3">
                      <span className="badge rounded-pill px-2.5 py-1 small fw-semibold" style={{ background: 'var(--bg-color)', border: '1px solid var(--card-border)', color: 'var(--text-secondary)', fontSize: '11px' }}>
                        <i className="bi bi-film me-1" style={{ color: '#059669' }}></i>
                        Recording Ready
                      </span>
                      <span className="badge rounded-pill px-2.5 py-1 small fw-semibold" style={{ background: 'var(--bg-color)', border: '1px solid var(--card-border)', color: 'var(--text-secondary)', fontSize: '11px' }}>
                        <i className="bi bi-file-earmark-text me-1 text-primary"></i>
                        Notes & PPT
                      </span>
                    </div>
                  </div>

                  <button 
                    className="btn class-box-btn-watch btn-sm rounded-pill w-100 fw-semibold d-flex align-items-center justify-content-center gap-1.5 py-2 mt-2 shadow-sm"
                    onClick={() => handleOpenClass(yesterdayClass)}
                  >
                    <i className="bi bi-play-fill fs-6 text-emerald"></i>
                    <span>Watch Recording</span>
                  </button>
                </div>
              </div>
            )}

            {/* 2. Today's Live / Scheduled Class Box */}
            {todayClass && (
              <div className="col-lg-4 col-md-6">
                <div className={`class-box-card class-box-today p-4 ${todayLiveStatus === 'live' ? 'class-box-live-glow' : 'class-box-today-glow'}`}>
                  <div>
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
                      {todayLiveStatus === 'live' ? (
                        <span className="badge bg-danger rounded-pill px-2.5 py-1 d-inline-flex align-items-center gap-1.5 text-white shadow-sm" style={{ fontSize: '11px', fontWeight: '700', animation: 'badgePulse 1.5s infinite' }}>
                          <span className="rounded-circle bg-white" style={{ width: '6px', height: '6px', display: 'inline-block' }}></span>
                          LIVE NOW
                        </span>
                      ) : (
                        <span className="badge rounded-pill px-2.5 py-1 fw-bold d-inline-flex align-items-center gap-1.5 shadow-sm" style={{ background: '#facc15', color: '#0f172a', fontSize: '11px' }}>
                          <i className="bi bi-broadcast"></i>
                          TODAY'S CLASS
                        </span>
                      )}
                      <span className="small text-muted fw-semibold" style={{ fontSize: '11.5px' }}>
                        <i className="bi bi-clock-history me-1"></i>
                        {todayClass.class_date ? (
                          'Today, ' + new Date(todayClass.class_date).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: true })
                        ) : 'Today'}
                      </span>
                    </div>

                    <div className="d-flex align-items-start gap-3 mb-3">
                      <div className="rounded-4 d-flex align-items-center justify-content-center flex-shrink-0 shadow-sm" style={{ 
                        width: '44px', 
                        height: '44px', 
                        background: todayLiveStatus === 'live' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(250, 204, 21, 0.25)', 
                        color: todayLiveStatus === 'live' ? '#ef4444' : '#b45309' 
                      }}>
                        <i className={`bi ${todayLiveStatus === 'live' ? 'bi-camera-video-fill' : 'bi-lightning-charge-fill'} fs-5`}></i>
                      </div>
                      <div className="flex-grow-1 min-w-0">
                        <span className="text-secondary text-uppercase fw-bold d-block mb-0.5" style={{ fontSize: '10.5px', letterSpacing: '0.05em' }}>Active Session</span>
                        <h6 className="fw-bold mb-0 text-dark text-truncate-2" style={{ letterSpacing: '-0.01em', lineHeight: 1.35, fontSize: '1rem' }}>
                          {todayClass.title && !todayClass.title.toLowerCase().includes('banner section') 
                            ? todayClass.title 
                            : 'Live AI Masterclass: Building Autonomous Agents'}
                        </h6>
                      </div>
                    </div>

                    <div className="d-flex flex-wrap align-items-center gap-1.5 mb-3">
                      <span className="badge rounded-pill px-2.5 py-1 small fw-semibold" style={{ background: 'var(--bg-color)', border: '1px solid var(--card-border)', color: 'var(--text-primary)', fontSize: '11px' }}>
                        <i className="bi bi-clock-fill me-1" style={{ color: '#d97706' }}></i>
                        {new Date(todayClass.class_date).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: true })}
                      </span>
                      {todayLiveStatus === 'upcoming' && timeRemainingToday && (
                        <span className="badge rounded-pill px-2.5 py-1 small fw-bold" style={{ 
                          background: 'rgba(250, 204, 21, 0.22)', 
                          color: '#92400e', 
                          border: '1px solid rgba(250, 204, 21, 0.5)',
                          fontSize: '11px'
                        }}>
                          <i className="bi bi-hourglass-split me-1"></i>
                          {timeRemainingToday}
                        </span>
                      )}
                    </div>
                  </div>

                  {todayLiveStatus === 'live' ? (
                    <button 
                      onClick={() => handleOpenClass(todayClass)}
                      className="btn btn-live-pulse btn-sm rounded-pill w-100 fw-bold text-white d-flex align-items-center justify-content-center gap-1.5 py-2 mt-2 shadow-sm"
                    >
                      <i className="bi bi-camera-video-fill"></i>
                      <span>Join Live Class Now</span>
                    </button>
                  ) : (
                    <button 
                      disabled 
                      className="btn btn-sm rounded-pill w-100 fw-semibold d-flex align-items-center justify-content-center gap-1.5 py-2 mt-2"
                      style={{ 
                        cursor: 'not-allowed', 
                        background: 'var(--bg-color)',
                        border: '1px solid var(--card-border)',
                        color: 'var(--text-secondary)'
                      }}
                    >
                      <i className="bi bi-lock-fill small text-muted"></i>
                      <span>Unlocks at {new Date(todayClass.class_date).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: true })}</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* 3. Upcoming Class Box */}
            {upcomingClass && (
              <div className="col-lg-4 col-md-6">
                <div className="class-box-card class-box-upcoming p-4">
                  <div>
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
                      <span className="badge rounded-pill px-2.5 py-1 fw-bold d-inline-flex align-items-center gap-1.5" style={{ 
                        background: 'rgba(59, 130, 246, 0.15)', 
                        color: '#1d4ed8', 
                        border: '1px solid rgba(59, 130, 246, 0.3)', 
                        fontSize: '11px' 
                      }}>
                        <i className="bi bi-calendar2-week-fill"></i>
                        UPCOMING
                      </span>
                      <span className="small text-muted fw-semibold" style={{ fontSize: '11.5px' }}>
                        <i className="bi bi-calendar-event me-1 text-primary"></i>
                        {upcomingClass.class_date ? (
                          new Date(upcomingClass.class_date).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric', year: 'numeric' }) + ', ' + new Date(upcomingClass.class_date).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: true })
                        ) : 'Upcoming'}
                      </span>
                    </div>

                    <div className="d-flex align-items-start gap-3 mb-3">
                      <div className="rounded-4 d-flex align-items-center justify-content-center flex-shrink-0 shadow-sm" style={{ 
                        width: '44px', 
                        height: '44px', 
                        background: 'rgba(59, 130, 246, 0.15)', 
                        color: '#2563eb' 
                      }}>
                        <i className="bi bi-rocket-takeoff-fill fs-5"></i>
                      </div>
                      <div className="flex-grow-1 min-w-0">
                        <span className="text-secondary text-uppercase fw-bold d-block mb-0.5" style={{ fontSize: '10.5px', letterSpacing: '0.05em' }}>Next Live Class</span>
                        <h6 className="fw-bold mb-0 text-dark text-truncate-2" style={{ letterSpacing: '-0.01em', lineHeight: 1.35, fontSize: '1rem' }}>
                          {upcomingClass.title}
                        </h6>
                      </div>
                    </div>

                    <div className="d-flex flex-wrap align-items-center gap-1.5 mb-3">
                      <span className="badge rounded-pill px-2.5 py-1 small fw-semibold" style={{ background: 'var(--bg-color)', border: '1px solid var(--card-border)', color: 'var(--text-primary)', fontSize: '11px' }}>
                        <i className="bi bi-clock-fill me-1" style={{ color: '#2563eb' }}></i>
                        {new Date(upcomingClass.class_date).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: true })}
                      </span>
                      {timeRemainingUpcoming && (
                        <span className="badge rounded-pill px-2.5 py-1 small fw-semibold" style={{ 
                          background: 'rgba(59, 130, 246, 0.15)', 
                          color: '#1d4ed8', 
                          border: '1px solid rgba(59, 130, 246, 0.3)',
                          fontSize: '11px'
                        }}>
                          <i className="bi bi-hourglass-split me-1"></i>
                          {timeRemainingUpcoming}
                        </span>
                      )}
                    </div>
                  </div>

                  <button 
                    disabled 
                    className="btn btn-sm rounded-pill w-100 fw-semibold d-flex align-items-center justify-content-center gap-1.5 py-2 mt-2 shadow-sm"
                    style={{ 
                      cursor: 'not-allowed', 
                      background: 'var(--bg-color)',
                      border: '1px solid var(--card-border)',
                      color: 'var(--text-secondary)'
                    }}
                  >
                    <i className="bi bi-lock-fill small text-muted"></i>
                    <span>Unlocks on {upcomingClass.class_date ? new Date(upcomingClass.class_date).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric', year: 'numeric' }) : 'Scheduled Date'}</span>
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>

        {/* Main Courses Section */}
        <div className="mb-5">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-4 gap-2">
            <div>
              <h2 className="fw-bold mb-1" style={{ letterSpacing: '-0.025em' }}>Your Learning Tracks</h2>
              <p className="text-secondary small mb-0">Continue your active tracks or explore specialized AI career curricula</p>
            </div>
          </div>
          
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
                        className="card hover-card h-100 border-2 shadow-sm cursor-pointer position-relative overflow-hidden" 
                        style={{ 
                          borderColor: 'var(--primary-color)',
                          borderRadius: '20px',
                          background: 'linear-gradient(135deg, rgba(var(--bs-primary-rgb), 0.08) 0%, var(--bg-card) 100%)' 
                        }}
                        onClick={() => handleExploreTrack(course)}
                      >
                        <div className="card-body p-4 d-flex flex-column justify-content-between">
                          <div>
                            <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
                              <div 
                                className="rounded-4 p-3 d-flex align-items-center justify-content-center shadow-sm" 
                                style={{ 
                                  background: 'linear-gradient(135deg, #facc15 0%, #eab308 100%)',
                                  color: '#0f172a',
                                  width: '54px',
                                  height: '54px'
                                }}
                              >
                                <i className={`bi ${getCategoryIcon(course.category)} fs-4`}></i>
                              </div>
                              <span className="badge bg-primary text-dark rounded-pill px-3 py-1.5 fw-bold" style={{ fontSize: '11px' }}>
                                <i className="bi bi-patch-check-fill me-1"></i>
                                Enrolled
                              </span>
                            </div>

                            <h5 className="fw-bold mb-2 text-dark" style={{ letterSpacing: '-0.02em' }}>{course.title}</h5>
                            <p className="text-secondary small line-clamp-2 mb-3">{course.description}</p>
                          </div>
                          
                          <div>
                            <div className="d-flex justify-content-between align-items-center mb-1.5 small fw-bold">
                              <span className="text-muted" style={{ fontSize: '12px' }}>Track Progress</span>
                              <span className="text-brand-accent fw-bold">{enrolledCourseProgress}%</span>
                            </div>
                            <div className="progress mb-3" style={{ height: '7px' }}>
                              <div className="progress-bar bg-primary rounded-pill" style={{ width: `${enrolledCourseProgress}%` }}></div>
                            </div>
                            <button 
                              className="btn btn-primary btn-sm w-100 py-2 fw-bold rounded-pill d-flex align-items-center justify-content-center gap-1.5 shadow-sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleExploreTrack(course);
                              }}
                            >
                              <span>Continue Track</span>
                              <i className="bi bi-arrow-right-short fs-5"></i>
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
                        className="card hover-card h-100 border-0 shadow-sm bg-white cursor-pointer position-relative"
                        style={{ borderRadius: '20px', border: '1px solid var(--card-border)' }}
                        onClick={() => handleExploreTrack(course)}
                      >
                        <div className="card-body p-4 d-flex flex-column justify-content-between">
                          <div>
                            <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
                              <div 
                                className="rounded-4 p-3 d-flex align-items-center justify-content-center"
                                style={{ 
                                  background: 'rgba(15, 23, 42, 0.06)',
                                  color: 'var(--text-primary)',
                                  width: '54px',
                                  height: '54px'
                                }}
                              >
                                <i className={`bi ${getCategoryIcon(course.category)} fs-4`}></i>
                              </div>
                              {(!user || !user.course_id || parseInt(user.course_id) !== course.id) && (
                                <span className="badge-available rounded-pill px-2.5 py-1 fw-bold small d-inline-flex align-items-center gap-1.5 shadow-sm" style={{ fontSize: '11px' }}>
                                  <span className="rounded-circle" style={{ width: '6px', height: '6px', backgroundColor: '#059669', display: 'inline-block' }}></span>
                                  <span>Available</span>
                                </span>
                              )}
                            </div>

                            <h5 className="fw-bold mb-2 text-dark" style={{ letterSpacing: '-0.02em' }}>{course.title}</h5>
                            <p className="text-secondary small line-clamp-2 mb-3">{course.description}</p>
                          </div>
                          
                          <button 
                            className={`btn ${hasAccess ? 'btn-outline-primary' : 'btn-outline-dark'} btn-sm w-100 py-2 fw-bold rounded-pill d-flex align-items-center justify-content-center gap-1.5`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleExploreTrack(course);
                            }}
                          >
                            {!hasAccess && <i className="bi bi-lock-fill small"></i>}
                            <span>Explore Track</span>
                            <i className="bi bi-arrow-right-short fs-5"></i>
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
        <div className="mb-5 mt-5 pt-2">
          <div className="text-center mb-4">
            <h2 className="fw-bold mb-1" style={{ letterSpacing: '-0.025em' }}>What Our Students Say</h2>
            <p className="text-secondary small mb-0">Join thousands of students and builders advancing their careers with NextGen</p>
          </div>
          
          <div className="reviews-marquee-container">
            <div className="reviews-marquee-track">
              {/* Duplicate the array to allow seamless scrolling loop */}
              {[...reviewsList, ...reviewsList].map((review, idx) => (
                <div 
                  className="card hover-card border-0 shadow-sm p-4" 
                  key={`${review.id}-${idx}`}
                  style={{ 
                    borderRadius: '20px', 
                    background: 'var(--bg-card)', 
                    border: '1px solid var(--card-border)',
                    width: '360px', 
                    flexShrink: 0 
                  }}
                >
                  <div className="card-body text-center d-flex flex-column justify-content-between h-100 p-0">
                    <div>
                      <img 
                        src={review.avatar} 
                        alt={review.name} 
                        className="rounded-circle mb-3 border border-2 border-warning shadow-sm" 
                        style={{ width: '68px', height: '68px', objectFit: 'cover' }} 
                      />
                      <div className="d-flex align-items-center justify-content-center gap-1.5 mb-1">
                        <h6 className="fw-bold mb-0 text-dark">{review.name}</h6>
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
                      <p className="text-primary small fw-semibold mb-2.5">{review.role}</p>
                      <div className="mb-3 text-warning" style={{ fontSize: '0.85rem' }}>
                        {[...Array(review.rating)].map((_, i) => (
                          <i key={i} className="bi bi-star-fill me-1"></i>
                        ))}
                        {[...Array(5 - review.rating)].map((_, i) => (
                          <i key={i} className="bi bi-star me-1"></i>
                        ))}
                      </div>
                    </div>
                    <p className="text-secondary fst-italic mb-0 small text-muted lh-base">"{review.comment}"</p>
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
