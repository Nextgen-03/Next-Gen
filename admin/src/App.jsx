import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import CreateCourse from './pages/CreateCourse';
import CourseWorkspace from './pages/CourseWorkspace';
import ModuleWebinars from './pages/ModuleWebinars';
import ModuleCheatSheets from './pages/ModuleCheatSheets';
import ModuleAssessments from './pages/ModuleAssessments';
import ModuleCodingLabs from './pages/ModuleCodingLabs';
import Login from './pages/Login';
import Students from './pages/Students';
import Settings from './pages/Settings';
import Placements from './pages/Placements';

// Helper to check if JWT token is expired
const isTokenExpired = (token) => {
  if (!token) return true;
  try {
    const payloadBase64 = token.split('.')[1];
    if (!payloadBase64) return true;
    const decoded = JSON.parse(atob(payloadBase64));
    if (decoded.exp && decoded.exp * 1000 < Date.now()) {
      return true;
    }
    return false;
  } catch (e) {
    return false;
  }
};

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught runtime error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container py-5 text-center my-4">
          <div className="card shadow-sm border-0 rounded-4 p-5 mx-auto bg-white" style={{ maxWidth: '600px' }}>
            <div className="text-warning mb-3">
              <i className="bi bi-exclamation-triangle-fill display-3"></i>
            </div>
            <h4 className="fw-bold text-dark mb-2">Display Error in Course Workspace</h4>
            <p className="text-muted small mb-4">
              {this.state.error?.message || "An unexpected rendering error occurred. Please try reloading the page."}
            </p>
            <div className="d-flex justify-content-center gap-2">
              <button 
                type="button" 
                className="btn btn-primary btn-sm px-4 fw-bold"
                onClick={() => window.location.reload()}
              >
                <i className="bi bi-arrow-clockwise me-1.5"></i> Reload
              </button>
              <button 
                type="button" 
                className="btn btn-outline-secondary btn-sm px-4 fw-bold"
                onClick={() => { window.location.href = '/'; }}
              >
                <i className="bi bi-house me-1.5"></i> Go to Dashboard
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Layout wrapper that guards access and limits layout rendering to authenticated admins
const ProtectedLayout = () => {
  const token = localStorage.getItem('admin_token');
  const userString = localStorage.getItem('admin_user');
  let isAdmin = false;

  if (token && userString) {
    try {
      const user = JSON.parse(userString);
      if (user.role === 'admin') {
        isAdmin = true;
      }
    } catch (e) {
      console.error('Failed to parse admin user info:', e);
    }
  }

  if (!isAdmin || isTokenExpired(token)) {
    // Clear potentially invalid token/user state
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    return <Navigate to="/login?expired=1" replace />;
  }

  return (
    <div className="wrapper">
      <Sidebar />
      <div className="main-content">
        <Navbar />
        <div className="container-fluid p-4">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </div>
      </div>
    </div>
  );
};

function App() {
  return (
    <ErrorBoundary>
      <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        
        {/* Protected Dashboard/Course routes */}
        <Route element={<ProtectedLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/course/new" element={<CreateCourse />} />
          <Route path="/course/:courseId" element={<CourseWorkspace />} />
          <Route path="/course/:courseId/module/:moduleId/webinars" element={<ModuleWebinars />} />
          <Route path="/course/:courseId/module/:moduleId/cheatsheets" element={<ModuleCheatSheets />} />
          <Route path="/course/:courseId/module/:moduleId/assessments" element={<ModuleAssessments />} />
          <Route path="/course/:courseId/module/:moduleId/coding-labs" element={<ModuleCodingLabs />} />
          <Route path="/students" element={<Students />} />
          <Route path="/placements" element={<Placements />} />
          <Route path="/settings" element={<Settings />} />
        </Route>

        {/* Catch-all redirect to Dashboard/Login */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  </ErrorBoundary>
  );
}

export default App;
