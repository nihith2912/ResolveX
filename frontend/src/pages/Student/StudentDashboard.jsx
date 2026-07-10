import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { FileText, Clock, RefreshCw, CheckCircle, ArrowRight, ShieldAlert, Sparkles, Inbox } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../services/api';

const COLORS = ['#6366f1', '#f59e0b', '#3b82f6', '#10b981', '#6b7280'];

const StudentDashboard = () => {
  const { user } = useAuth();
  const { notifications } = useSocket();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      // 1. Fetch dashboard metrics
      const statsRes = await api.get('/analytics/dashboard');
      setStats(statsRes.data);

      // 2. Fetch student complaints history
      const listRes = await api.get('/complaints/student');
      setComplaints(listRes.data);
    } catch (err) {
      console.error('Error fetching dashboard datasets:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [notifications]); // Re-fetch on incoming socket updates

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Loading student workspace details...</p>
      </div>
    );
  }

  // Prep Chart data
  const chartData = stats
    ? [
        { name: 'Submitted', value: stats.pending || 0 },
        { name: 'In Progress', value: stats.inProgress || 0 },
        { name: 'Resolved', value: stats.resolved || 0 },
        { name: 'Closed', value: stats.closed || 0 },
      ].filter((item) => item.value > 0)
    : [];

  const recentComplaints = complaints.slice(0, 5);

  return (
    <div className="max-w-6xl mx-auto py-6 px-4 space-y-8">
      
      {/* Welcome Hero header banner */}
      <div className="glass-card p-6 border border-slate-200/50 dark:border-slate-800 shadow-sm relative overflow-hidden bg-gradient-to-r from-brand-600/5 to-transparent">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial-gradient from-brand-500/10 to-transparent pointer-events-none hidden md:block" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-800 dark:text-white leading-tight flex items-center gap-2">
              ResolveX Campus Desk <Sparkles className="w-5 h-5 text-indigo-500" />
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
              Submit issues and track repair workflows instantly. Current registered ID: <strong className="dark:text-slate-300">{user?.studentId}</strong>
            </p>
          </div>
          <Link
            to="/submit-complaint"
            className="px-5 py-3.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold text-xs shadow-md shadow-brand-500/20 flex items-center justify-center gap-1.5 interactive-btn self-start md:self-auto"
          >
            File New Complaint <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Metric Tiles grids */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Filed */}
        <div className="glass-card p-5 border border-slate-200/60 dark:border-slate-800 shadow-sm flex items-center gap-4 card-gradient-purple">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center flex-shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Total Filed</span>
            <span className="text-xl font-black text-slate-800 dark:text-white mt-0.5">{stats?.total || 0}</span>
          </div>
        </div>

        {/* Pending Review */}
        <div className="glass-card p-5 border border-slate-200/60 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center flex-shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Pending</span>
            <span className="text-xl font-black text-slate-800 dark:text-white mt-0.5">{stats?.pending || 0}</span>
          </div>
        </div>

        {/* In Progress */}
        <div className="glass-card p-5 border border-slate-200/60 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center flex-shrink-0">
            <RefreshCw className="w-5 h-5 animate-spin-slow" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">In Progress</span>
            <span className="text-xl font-black text-slate-800 dark:text-white mt-0.5">{stats?.inProgress || 0}</span>
          </div>
        </div>

        {/* Resolved & Closed */}
        <div className="glass-card p-5 border border-slate-200/60 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center flex-shrink-0">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Resolved</span>
            <span className="text-xl font-black text-slate-800 dark:text-white mt-0.5">{(stats?.resolved || 0) + (stats?.closed || 0)}</span>
          </div>
        </div>
      </div>

      {/* Main dashboard body charts + history */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left column: recent complaints list */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-800 dark:text-white">Active Complaint Tracker</h2>
            <Link to="/history" className="text-xs text-brand-500 font-bold hover:underline">
              View All History
            </Link>
          </div>

          {recentComplaints.length === 0 ? (
            <div className="glass-card p-12 border border-slate-200/60 dark:border-slate-800/60 text-center flex flex-col items-center justify-center">
              <Inbox className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-2" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No complaints filed yet</p>
              <p className="text-xs text-slate-400 mt-1 max-w-xs leading-relaxed">
                If you are facing electricity flickering, cafeteria sanitation issues, or hostel wifi breakdown, file your first issue.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentComplaints.map((comp) => (
                <div
                  key={comp._id}
                  onClick={() => navigate(`/complaints/${comp._id}`)}
                  className="glass-card p-5 border border-slate-200/60 dark:border-slate-800 hover:border-brand-500/30 dark:hover:border-brand-500/30 transition-all duration-200 cursor-pointer shadow-sm flex items-center justify-between gap-4"
                >
                  <div className="space-y-1 overflow-hidden mr-4">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-extrabold text-brand-600 dark:text-brand-400 uppercase tracking-widest bg-brand-50 dark:bg-brand-950/40 px-2 py-0.5 rounded">
                        {comp.complaintId}
                      </span>
                      <span className="text-slate-400 text-[10px]">
                        {new Date(comp.createdDate).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold truncate text-slate-800 dark:text-white">{comp.title}</h3>
                    <p className="text-xs text-slate-400 truncate">{comp.location}</p>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                    {/* Status badge */}
                    <span className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${
                      comp.status === 'submitted' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400' :
                      comp.status === 'assigned' ? 'bg-orange-50 text-orange-600 dark:bg-orange-950/30 dark:text-orange-400' :
                      comp.status === 'in_progress' ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400' :
                      comp.status === 'resolved' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400 animate-pulse' :
                      'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}>
                      {comp.status}
                    </span>
                    {/* Priority badge */}
                    <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded border ${
                      comp.priority === 'critical' ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/30 dark:bg-red-950/20' :
                      comp.priority === 'high' ? 'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-900/30 dark:bg-orange-950/20' :
                      comp.priority === 'medium' ? 'border-yellow-200 bg-yellow-50 text-yellow-700 dark:border-yellow-900/30 dark:bg-yellow-950/20' :
                      'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800'
                    }`}>
                      {comp.priority}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right column: status charts */}
        <div className="space-y-6">
          <div className="glass-card p-6 border border-slate-200/60 dark:border-slate-800/60 shadow-sm flex flex-col items-center">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white self-start mb-4">Issues Status Breakup</h3>
            {chartData.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                No active complaints to graph.
              </div>
            ) : (
              <div className="w-full h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '8px',
                        border: 'none',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                      }}
                    />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Quick FAQ info widget */}
          <div className="glass-card p-6 border border-slate-200/60 dark:border-slate-800/60 shadow-sm bg-gradient-to-br from-brand-500/5 to-transparent">
            <h3 className="font-bold text-xs text-brand-600 dark:text-brand-400 uppercase tracking-widest mb-3">Resolution SLA Timelines</h3>
            <div className="space-y-2.5 text-[11px] text-slate-500 dark:text-slate-400">
              <p>🚨 <strong>Critical issues:</strong> Actioned under 4 hours (medical emergencies, sparking wires).</p>
              <p>⚡ <strong>High urgency:</strong> Restored in 24 hours (wifi router blackout, water valves leaks).</p>
              <p>🛠️ <strong>Standard repairs:</strong> Addressed in 3 days (classroom furniture, laboratory gear).</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default StudentDashboard;
