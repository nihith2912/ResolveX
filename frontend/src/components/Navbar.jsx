import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Bell, X, CheckSquare, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import ThemeToggle from './ThemeToggle';
import { AnimatePresence, motion } from 'framer-motion';

const Navbar = ({ toggleSidebar }) => {
  const { user } = useAuth();
  const { notifications, unreadCount, markAllAsRead, clearNotifications } = useSocket();
  const [showNotifications, setShowNotifications] = useState(false);
  const navigate = useNavigate();

  const handleNotificationClick = (notify) => {
    setShowNotifications(false);
    if (notify.complaintReference) {
      if (user.role === 'staff') {
        navigate(`/staff/complaints/${notify.complaintReference}`);
      } else {
        navigate(`/complaints/${notify.complaintReference}`);
      }
    }
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between px-6 py-4 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
      {/* Left items: sidebar hamburger menu */}
      <div className="flex items-center gap-4">
        <button
          onClick={toggleSidebar}
          className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 lg:hidden interactive-btn"
          aria-label="Toggle Sidebar Menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="hidden lg:block">
          <h2 className="text-xl font-bold text-slate-800 dark:text-white">
            Welcome back, <span className="text-brand-600 dark:text-brand-400 font-extrabold">{user?.fullName.split(' ')[0]}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">ResolveX Campus Portal Dashboard</p>
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-3">
        <ThemeToggle />

        {/* Notifications badge & Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-all duration-200 relative interactive-btn"
            aria-label="View notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-4 h-4 text-[9px] font-bold text-white bg-rose-600 rounded-full flex items-center justify-center animate-bounce">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown Drawer */}
          <AnimatePresence>
            {showNotifications && (
              <>
                <div
                  className="fixed inset-0 z-40 bg-transparent"
                  onClick={() => setShowNotifications(false)}
                />
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-2.5 w-80 z-50 glass-card p-4 overflow-hidden border border-slate-200 dark:border-slate-800 shadow-xl max-h-[450px] flex flex-col"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                    <h3 className="font-bold text-sm text-slate-800 dark:text-white">Notifications</h3>
                    <div className="flex gap-2">
                      <button
                        onClick={markAllAsRead}
                        className="p-1 rounded text-slate-400 hover:text-brand-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        title="Mark all as read"
                      >
                        <CheckSquare className="w-4 h-4" />
                      </button>
                      <button
                        onClick={clearNotifications}
                        className="p-1 rounded text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        title="Clear notifications"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* List */}
                  <div className="flex-1 overflow-y-auto custom-scrollbar mt-2 space-y-2">
                    {notifications.length === 0 ? (
                      <div className="text-center py-8 text-slate-400 dark:text-slate-500 text-xs">
                        No notifications to display
                      </div>
                    ) : (
                      notifications.map((notify, idx) => (
                        <div
                          key={idx}
                          onClick={() => handleNotificationClick(notify)}
                          className={`p-3 rounded-xl cursor-pointer transition text-xs border border-transparent hover:border-brand-500/30 hover:bg-brand-50/20 dark:hover:bg-slate-800/40 ${
                            !notify.isRead
                              ? 'bg-slate-100/60 dark:bg-slate-800/60 font-semibold'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          <p>{notify.message}</p>
                          <span className="text-[10px] text-slate-400 block mt-1">
                            {new Date(notify.timestamp || notify.createdDate).toLocaleTimeString()}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        {/* Desktop User Avatar profile */}
        <div className="items-center gap-2.5 hidden sm:flex">
          <img
            src={user?.profileImage || 'https://api.dicebear.com/7.x/adventurer/svg?seed=' + user?.fullName}
            alt="User Avatar"
            className="w-10 h-10 rounded-full border border-slate-200 dark:border-slate-800 bg-white"
          />
        </div>
      </div>
    </header>
  );
};

export default Navbar;
