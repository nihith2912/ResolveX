import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  FilePlus2,
  History,
  User,
  Users,
  Building2,
  BarChart3,
  LogOut,
  ShieldCheck,
  Briefcase
} from 'lucide-react';

const Sidebar = ({ isOpen, toggleSidebar }) => {
  const { user, logout } = useAuth();

  if (!user) return null;

  // Define navigation items based on User Role
  const navigationConfig = {
    student: [
      { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { name: 'Submit Issue', path: '/submit-complaint', icon: FilePlus2 },
      { name: 'My History', path: '/history', icon: History },
      { name: 'Profile', path: '/profile', icon: User },
    ],
    staff: [
      { name: 'Dashboard', path: '/staff/dashboard', icon: LayoutDashboard },
      { name: 'Workload Feed', path: '/staff/complaints', icon: Briefcase },
      { name: 'Profile', path: '/profile', icon: User },
    ],
    admin: [
      { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
      { name: 'Manage Users', path: '/admin/users', icon: Users },
      { name: 'Departments', path: '/admin/departments', icon: Building2 },
      { name: 'Analytics & Reports', path: '/admin/analytics', icon: BarChart3 },
      { name: 'Profile', path: '/profile', icon: User },
    ],
  };

  const menuItems = navigationConfig[user.role] || [];

  const handleLinkClick = () => {
    if (window.innerWidth < 1024) {
      toggleSidebar(); // Close sidebar on mobile drawer selection
    }
  };

  return (
    <>
      {/* Mobile Overlay backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm lg:hidden"
          onClick={toggleSidebar}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col w-64 border-r bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 transition-transform duration-300 lg:translate-x-0 lg:static lg:h-screen ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Logo banner */}
        <div className="flex items-center gap-2 px-6 py-5 border-b border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-brand-600 text-white">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-extrabold text-lg text-slate-800 dark:text-white leading-none">ResolveX</h1>
            <span className="text-[10px] text-brand-600 dark:text-brand-400 font-semibold tracking-wider uppercase">Campus Portal</span>
          </div>
        </div>

        {/* User Card info inside Sidebar */}
        <div className="px-4 py-4 mt-2">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40">
            <img
              src={user.profileImage || 'https://api.dicebear.com/7.x/adventurer/svg?seed=' + user.fullName}
              alt="Profile"
              className="w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 bg-white"
            />
            <div className="overflow-hidden">
              <h2 className="text-sm font-semibold truncate text-slate-800 dark:text-slate-200">{user.fullName}</h2>
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">{user.role}</span>
            </div>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 px-4 py-2 space-y-1 overflow-y-auto custom-scrollbar">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={handleLinkClick}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 ${
                    isActive
                      ? 'bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                {item.name}
              </NavLink>
            );
          })}
        </nav>

        {/* Logout bottom trigger */}
        <div className="p-4 border-t border-slate-200/80 dark:border-slate-800">
          <button
            onClick={() => {
              logout();
              handleLinkClick();
            }}
            className="flex items-center gap-3 w-full px-4 py-3 text-sm font-medium rounded-xl text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30 transition-all duration-200 interactive-btn"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
