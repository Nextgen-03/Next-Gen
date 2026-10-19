import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import MyJourney from './pages/MyJourney';

import Playground from './pages/Playground';
import Login from './pages/Login';
import CourseDetail from './pages/CourseDetail';
import PlacementCell from './pages/PlacementCell';
import Attendance from './pages/Attendance';

// ScrollToTop resets scroll position whenever route changes
const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
};

// Protected Element that only renders the element if the user is authenticated (student or admin)
const ProtectedElement = ({ element }) => {
  const token = localStorage.getItem('token');
  const userString = localStorage.getItem('user');
  let isAuthenticated = false;

  if (token && userString) {
    try {
      const user = JSON.parse(userString);
      if (user.role === 'student' || user.role === 'admin') {
        isAuthenticated = true;
      }
    } catch (e) {
      console.error('Error parsing session user info:', e);
    }
  }

  if (!isAuthenticated) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    return <Navigate to="/login" replace />;
  }

  return element;
};

// Protected Layout that only renders Navbar/Footer and Outlet if the user is authenticated (student or admin)
const ProtectedLayout = ({ theme, toggleTheme }) => {
  const { pathname } = useLocation();
  const isPlayground = pathname === '/playground';
  const token = localStorage.getItem('token');
  const userString = localStorage.getItem('user');
  let isAuthenticated = false;

  if (token && userString) {
    try {
      const user = JSON.parse(userString);
      // Both 'student' and 'admin' roles can access the frontend portal
      if (user.role === 'student' || user.role === 'admin') {
        isAuthenticated = true;
      }
    } catch (e) {
      console.error('Error parsing session user info:', e);
    }
  }

  if (!isAuthenticated) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar theme={theme} toggleTheme={toggleTheme} />
      <main className="flex-grow-1">
        <Outlet />
      </main>
      {!isPlayground && <Footer />}
    </div>
  );
};

function App() {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
  };

  return (
    <Router>
      <ScrollToTop />
      <Routes>
        <Route path="/login" element={<Login theme={theme} toggleTheme={toggleTheme} />} />

        {/* Protected Portal Routes */}
        <Route element={<ProtectedLayout theme={theme} toggleTheme={toggleTheme} />}>
          <Route path="/" element={<Home />} />
          <Route path="/courses" element={<MyJourney />} />

          <Route path="/playground" element={<Playground />} />
          <Route path="/placement" element={<PlacementCell />} />
          <Route path="/attendance" element={<Attendance />} />
        </Route>

        {/* Protected Fullscreen CourseDetail Routes */}
        <Route path="/course-detail/:courseId" element={<ProtectedElement element={<CourseDetail theme={theme} toggleTheme={toggleTheme} />} />} />
        <Route path="/course-detail/:courseId/:moduleId" element={<ProtectedElement element={<CourseDetail theme={theme} toggleTheme={toggleTheme} />} />} />
        <Route path="/course-detail/:courseId/:moduleId/:topicId" element={<ProtectedElement element={<CourseDetail theme={theme} toggleTheme={toggleTheme} />} />} />

        {/* Catch-all redirect to Portal */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;

