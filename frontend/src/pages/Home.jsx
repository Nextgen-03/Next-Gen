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

    if (hasAccess) {
      navigate(`/courses?courseId=${course.id}`);
      return;
    }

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

        @keyframes robotWave {
          0%, 100% { transform: rotate(0deg); }
          20% { transform: rotate(-18deg); }
          40% { transform: rotate(12deg); }
          60% { transform: rotate(-14deg); }
          80% { transform: rotate(8deg); }
        }

        @keyframes botFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-7px); }
        }

        @keyframes eyeBlink {
          0%, 90%, 100% { opacity: 1; transform: scaleY(1); }
          95% { opacity: 0.15; transform: scaleY(0.1); }
        }

        @keyframes antennaPulse {
          0%, 100% { transform: scale(1); opacity: 0.7; }
          50% { transform: scale(1.6); opacity: 0; }
        }

        @keyframes floatBadge1 {
          0%, 100% { transform: translateY(0) rotate(-4deg); }
          50% { transform: translateY(-7px) rotate(4deg); }
        }

        @keyframes floatBadge2 {
          0%, 100% { transform: translateY(0) rotate(4deg); }
          50% { transform: translateY(-8px) rotate(-4deg); }
        }

        .robot-waving-arm {
          transform-origin: 32px 100px;
          animation: robotWave 2.4s ease-in-out infinite;
        }

        .bot-floating-container {
          animation: botFloat 3.8s ease-in-out infinite;
        }

        .bot-eye {
          transform-origin: 70px 58px;
          animation: eyeBlink 4s ease-in-out infinite;
        }

        .antenna-pulse {
          transform-origin: 70px 22px;
          animation: antennaPulse 2s ease-out infinite;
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

              <h1 className="display-5 fw-extrabold mb-2" style={{ fontWeight: 800, color: 'var(--text-primary)' }}>
                Welcome Back, {user ? user.name : 'NextGenian'}! 👋
              </h1>
              <p className="lead text-secondary mb-0" style={{ fontSize: '1.05rem', maxWidth: '580px', fontWeight: 500, lineHeight: 1.6 }}>
                Ready to level up your GenAI skills today? Let's pick up right where you left off.
              </p>
            </div>
            
            <div className="col-md-4 d-flex justify-content-center">
              {/* NextGen AI Cyber Bot Mascot */}
              <div className="position-relative d-flex align-items-center justify-content-center bot-floating-container" style={{ width: '190px', height: '175px' }}>
                {/* Ambient Soft Glow that blends seamlessly in dark & light mode */}
                <div 
                  className="position-absolute rounded-circle" 
                  style={{
                    width: '220px',
                    height: '220px',
                    background: 'radial-gradient(circle, rgba(250, 204, 21, 0.2) 0%, rgba(250, 204, 21, 0.04) 50%, transparent 75%)',
                    filter: 'blur(22px)',
                    zIndex: 0
                  }} 
                />

                {/* Floating Tech Badges */}
                <div className="position-absolute floating-tech-badge-1" style={{ top: '6px', left: '-12px', zIndex: 3 }}>
                  <span className="badge rounded-pill shadow-sm" style={{ 
                    background: 'rgba(250, 204, 21, 0.18)', 
                    color: '#facc15', 
                    border: '1px solid rgba(250, 204, 21, 0.45)',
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
                    border: '1px solid rgba(16, 185, 129, 0.45)',
                    backdropFilter: 'blur(6px)',
                    fontSize: '11px',
                    fontWeight: 700
                  }}>
                    &#123; AI &#125;
                  </span>
                </div>

                {/* Cyber Bot SVG */}
                <svg width="160" height="160" viewBox="0 0 140 140" style={{ position: 'relative', zIndex: 2 }}>
                  <defs>
                    <linearGradient id="botGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#fde047" />
                      <stop offset="50%" stopColor="#eab308" />
                      <stop offset="100%" stopColor="#ca8a04" />
                    </linearGradient>
                    <linearGradient id="botCyanGlow" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#38bdf8" />
                      <stop offset="100%" stopColor="#0284c7" />
                    </linearGradient>
                    <linearGradient id="botChromeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#ffffff" />
                      <stop offset="55%" stopColor="#f1f5f9" />
                      <stop offset="100%" stopColor="#cbd5e1" />
                    </linearGradient>
                    <linearGradient id="botVisorGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#18181b" />
                      <stop offset="100%" stopColor="#09090b" />
                    </linearGradient>
                    <linearGradient id="botHoodieGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#1e293b" />
                      <stop offset="100%" stopColor="#0f172a" />
                    </linearGradient>
                    <linearGradient id="botJointGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#64748b" />
                      <stop offset="100%" stopColor="#334155" />
                    </linearGradient>
                  </defs>

                  {/* Tech Aura Ring behind bot */}
                  <circle cx="70" cy="70" r="56" fill="url(#botGoldGrad)" opacity="0.1" />
                  <circle cx="70" cy="70" r="52" fill="none" stroke="url(#botGoldGrad)" strokeWidth="1.2" strokeDasharray="4 3" opacity="0.35" />

                  {/* Body / Dark Obsidian Tech Hoodie */}
                  <path d="M36 126 C36 102, 50 96, 70 96 C90 96, 104 102, 104 126 Z" fill="url(#botHoodieGrad)" stroke="#334155" strokeWidth="1.5" />
                  
                  {/* Collar V-neck & Gold Zipper */}
                  <path d="M57 96 L70 114 L83 96" fill="none" stroke="#475569" strokeWidth="2" />
                  <line x1="70" y1="114" x2="70" y2="126" stroke="url(#botGoldGrad)" strokeWidth="2.5" strokeLinecap="round" />
                  
                  {/* NextGen Brand Chevron Badge on Chest */}
                  <circle cx="84" cy="108" r="4.5" fill="url(#botGoldGrad)" />
                  <path d="M82 109 L84 106 L86 109" stroke="#0f172a" strokeWidth="1.2" fill="none" strokeLinecap="round" />

                  {/* Neck Joint */}
                  <rect x="62" y="88" width="16" height="10" rx="3" fill="url(#botJointGrad)" stroke="#1e293b" strokeWidth="1" />
                  <line x1="62" y1="93" x2="78" y2="93" stroke="url(#botGoldGrad)" strokeWidth="1.5" />

                  {/* Antenna */}
                  <line x1="70" y1="36" x2="70" y2="24" stroke="url(#botJointGrad)" strokeWidth="2.5" strokeLinecap="round" />
                  <circle cx="70" cy="22" r="3.5" fill="url(#botGoldGrad)" />
                  <circle cx="70" cy="22" r="7" fill="none" stroke="url(#botGoldGrad)" strokeWidth="1" opacity="0.6" className="antenna-pulse" />

                  {/* Head / Capsule Shape */}
                  <rect x="40" y="36" width="60" height="52" rx="26" fill="url(#botChromeGrad)" stroke="#94a3b8" strokeWidth="1.5" />

                  {/* Side Ear Sensors / Audio Pods */}
                  <rect x="34" y="52" width="8" height="20" rx="4" fill="url(#botJointGrad)" stroke="#1e293b" strokeWidth="1" />
                  <rect x="35" y="56" width="3" height="12" rx="1.5" fill="url(#botCyanGlow)" />
                  <rect x="98" y="52" width="8" height="20" rx="4" fill="url(#botJointGrad)" stroke="#1e293b" strokeWidth="1" />
                  <rect x="102" y="56" width="3" height="12" rx="1.5" fill="url(#botCyanGlow)" />

                  {/* Visor Screen */}
                  <rect x="46" y="44" width="48" height="34" rx="17" fill="url(#botVisorGrad)" stroke="#334155" strokeWidth="1" />
                  {/* Visor Glass Reflection */}
                  <path d="M52 48 Q70 42, 88 48 Q70 45, 52 48 Z" fill="#ffffff" opacity="0.25" />

                  {/* Expressive Digital Cyan LED Eyes */}
                  <path d="M56 60 Q62 53, 68 60" fill="none" stroke="url(#botCyanGlow)" strokeWidth="2.8" strokeLinecap="round" className="bot-eye" />
                  <path d="M72 60 Q78 53, 84 60" fill="none" stroke="url(#botCyanGlow)" strokeWidth="2.8" strokeLinecap="round" className="bot-eye" />
                  {/* Digital Smile */}
                  <path d="M66 68 Q70 71, 74 68" fill="none" stroke="url(#botCyanGlow)" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />

                  {/* Articulated Waving Arm */}
                  <g className="robot-waving-arm">
                    {/* Shoulder */}
                    <circle cx="32" cy="100" r="5" fill="url(#botJointGrad)" />
                    {/* Upper Arm */}
                    <path d="M32 100 L22 84" stroke="url(#botHoodieGrad)" strokeWidth="8" strokeLinecap="round" />
                    {/* Elbow Joint */}
                    <circle cx="22" cy="84" r="4.5" fill="url(#botJointGrad)" />
                    {/* Forearm Cuff (Gold) */}
                    <line x1="18" y1="74" x2="24" y2="72" stroke="url(#botGoldGrad)" strokeWidth="2" strokeLinecap="round" />
                    {/* Forearm */}
                    <path d="M22 84 L17 64" stroke="url(#botChromeGrad)" strokeWidth="7" strokeLinecap="round" />
                    {/* Robotic Hand */}
                    <circle cx="16" cy="58" r="4.5" fill="url(#botChromeGrad)" stroke="#94a3b8" strokeWidth="0.8" />
                    {/* Rounded Digits Waving */}
                    <path d="M12 55 C10 50, 13 47, 15 51" stroke="url(#botCyanGlow)" strokeWidth="2" strokeLinecap="round" />
                    <path d="M15 53 C14 47, 18 45, 19 49" stroke="url(#botCyanGlow)" strokeWidth="2" strokeLinecap="round" />
                    <path d="M18 54 C18 48, 22 47, 22 51" stroke="url(#botCyanGlow)" strokeWidth="2" strokeLinecap="round" />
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
              <div className="text-center py-5 w-100" style={{ minHeight: '240px', paddingBottom: '90px' }}>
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
