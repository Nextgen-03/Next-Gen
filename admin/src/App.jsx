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

  if (!isAdmin) {
    // Clear potentially invalid token/user state
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="wrapper">
      <Sidebar />
      <div className="main-content">
        <Navbar />
        <div className="container-fluid p-4">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

function App() {
  return (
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
  );
}

export default App;
