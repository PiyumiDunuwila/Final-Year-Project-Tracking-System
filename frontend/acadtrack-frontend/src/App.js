import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Admin1 from './pages/Admin1';
import AdminDashboard from './pages/AdminDashboard';
import AdminStudents from './pages/AdminStudents';
import AdminStaff from './pages/AdminStaff';
import AdminTrash from './pages/AdminTrash';
import AdminSettings from './pages/AdminSettings';
import AdminIPA from './pages/AdminIPA';
import AdminAnalytics from './pages/AdminAnalytics';
import AdminErrorLogs from './pages/AdminErrorLogs';
import AddAccount from './pages/AddAccount';
import EditAccount from './pages/EditAccount';
import AddIPAAccount from './pages/AddIPAAccount';
import StudentLogin from './pages/StudentLogin';
import StudentDashboard from './pages/StudentDashboard';
import StudentProfile from './pages/StudentProfile';
import StudentNotifications from './pages/StudentNotifications';
import StudentEvaluation from './pages/StudentEvaluation';
import ChangePassword from './pages/ChangePassword';
import StaffDashboard from './pages/StaffDashboard';

function App() {
  return (
    <Router>
      <Routes>
        {/* Root sends everyone to the student/staff login — the admin login
            is no longer the site's default landing page. */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Admin */}
        <Route path="/admin/login" element={<Admin1 />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/students" element={<AdminStudents />} />
        <Route path="/admin/staff" element={<AdminStaff />} />
        <Route path="/admin/trash" element={<AdminTrash />} />
        <Route path="/admin/settings" element={<AdminSettings />} />
        <Route path="/admin/ipa" element={<AdminIPA />} />
        <Route path="/admin/analytics" element={<AdminAnalytics />} />
        <Route path="/admin/error-logs" element={<AdminErrorLogs />} />
        <Route path="/admin/add-account" element={<AddAccount />} />
        <Route path="/admin/edit-account/:id" element={<EditAccount />} />
        <Route path="/admin/ipa/add-account" element={<AddIPAAccount />} />

        {/* Student & Staff Login */}
        <Route path="/login" element={<StudentLogin />} />

        {/* Student */}
        <Route path="/student/dashboard" element={<StudentDashboard />} />
        <Route path="/student/profile" element={<StudentProfile />} />
        <Route path="/student/notifications" element={<StudentNotifications />} />
        <Route path="/student/evaluation" element={<StudentEvaluation />} />
        <Route path="/student/change-password" element={<ChangePassword />} />

        {/* Staff */}
        <Route path="/staff/dashboard" element={<StaffDashboard />} />
      </Routes>
    </Router>
  );
}

export default App;