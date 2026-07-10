import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Common pages
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';

// Student views
import StudentDashboard from './pages/Student/StudentDashboard';
import SubmitComplaint from './pages/Student/SubmitComplaint';
import ComplaintDetails from './pages/Student/ComplaintDetails';
import ComplaintHistory from './pages/Student/ComplaintHistory';

// Staff views
import StaffDashboard from './pages/Staff/StaffDashboard';
import StaffComplaintDetails from './pages/Staff/StaffComplaintDetails';

// Admin views
import AdminDashboard from './pages/Admin/AdminDashboard';
import ManageUsers from './pages/Admin/ManageUsers';
import ManageDepartments from './pages/Admin/ManageDepartments';
import SystemAnalytics from './pages/Admin/SystemAnalytics';

// Sidebars & Headers
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';

/**
 * Standard Authenticated Layout template
 */
const AppLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-darkBg transition-colors duration-300">
      <Sidebar isOpen={sidebarOpen} toggleSidebar={toggleSidebar} />
      <div className="flex-1 flex flex-col overflow-hidden relative">
        <Navbar toggleSidebar={toggleSidebar} />
        <main className="flex-1 overflow-y-auto custom-scrollbar p-6 bg-slate-50/50 dark:bg-darkBg-darker/40">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

/**
 * Route protection checking if user is logged in
 */
const ProtectedRoute = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-darkBg gap-3">
        <div className="w-10 h-10 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Loading user credentials...</p>
      </div>
    );
  }

  return user ? <Outlet /> : <Navigate to="/login" replace />;
};

/**
 * Role authorization route wrapper
 */
const RoleRoute = ({ allowedRoles }) => {
  const { user } = useAuth();
  
  if (!user || !allowedRoles.includes(user.role)) {
    // Redirect if they try to access routes beyond their role scope
    const fallbackMap = {
      admin: '/admin/dashboard',
      staff: '/staff/dashboard',
      student: '/dashboard'
    };
    return <Navigate to={fallbackMap[user?.role] || '/login'} replace />;
  }

  return <Outlet />;
};

function App() {
  const { user } = useAuth();

  return (
    <Router>
      <Routes>
        {/* Auth routes */}
        <Route
          path="/login"
          element={
            user ? (
              <Navigate
                to={
                  user.role === 'admin'
                    ? '/admin/dashboard'
                    : user.role === 'staff'
                    ? '/staff/dashboard'
                    : '/dashboard'
                }
                replace
              />
            ) : (
              <Login />
            )
          }
        />
        <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <Register />} />

        {/* Protected Dashboard Layout routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            
            {/* Student workspace routes */}
            <Route element={<RoleRoute allowedRoles={['student']} />}>
              <Route path="/dashboard" element={<StudentDashboard />} />
              <Route path="/submit-complaint" element={<SubmitComplaint />} />
              <Route path="/complaints/:id" element={<ComplaintDetails />} />
              <Route path="/history" element={<ComplaintHistory />} />
            </Route>

            {/* Staff workspace routes */}
            <Route element={<RoleRoute allowedRoles={['staff']} />}>
              <Route path="/staff/dashboard" element={<StaffDashboard />} />
              <Route path="/staff/complaints" element={<StaffDashboard />} />
              <Route path="/staff/complaints/:id" element={<StaffComplaintDetails />} />
            </Route>

            {/* Admin workspace routes */}
            <Route element={<RoleRoute allowedRoles={['admin']} />}>
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/users" element={<ManageUsers />} />
              <Route path="/admin/departments" element={<ManageDepartments />} />
              <Route path="/admin/analytics" element={<SystemAnalytics />} />
            </Route>

            {/* Common shared profile settings page */}
            <Route path="/profile" element={<Profile />} />

          </Route>
        </Route>

        {/* Default Catchall Redirect */}
        <Route
          path="*"
          element={
            <Navigate
              to={
                !user
                  ? '/login'
                  : user.role === 'admin'
                  ? '/admin/dashboard'
                  : user.role === 'staff'
                  ? '/staff/dashboard'
                  : '/dashboard'
              }
              replace
            />
          }
        />
      </Routes>
    </Router>
  );
}

export default App;
