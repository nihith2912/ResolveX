import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Users, FileText, CheckCircle2, Clock, ShieldAlert, Sparkles, Building2, TrendingUp, RefreshCw, BarChart2 } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import api from '../../services/api';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [trends, setTrends] = useState([]);
  const [depts, setDepts] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAdminData = async () => {
    try {
      const statsRes = await api.get('/analytics/dashboard');
      setStats(statsRes.data);

      const trendsRes = await api.get('/analytics/trends');
      setTrends(trendsRes.data);

      const deptsRes = await api.get('/analytics/departments');
      setDepts(deptsRes.data);

      const logRes = await api.get('/analytics/activity');
      setActivities(logRes.data.slice(0, 8)); // Top 8 recent events
    } catch (err) {
      console.error('Error fetching admin workspace data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Loading admin control panel...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 space-y-8">
      
      {/* Header banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 dark:text-white leading-tight flex items-center gap-2">
            Administrator Console <Sparkles className="w-5 h-5 text-indigo-500" />
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            System performance statistics, workload routing maps, and system-wide audits.
          </p>
        </div>

        <div className="flex gap-2">
          <Link
            to="/admin/analytics"
            className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold text-xs shadow-md transition flex items-center gap-1.5 interactive-btn"
          >
            <BarChart2 className="w-4 h-4" /> Comprehensive Reports
          </Link>
        </div>
      </div>

      {/* Numerical metric tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Users */}
        <div className="glass-card p-5 border border-slate-200/60 dark:border-slate-800/80 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center flex-shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Total Members</span>
            <span className="text-xl font-black text-slate-800 dark:text-white mt-0.5">{stats?.usersCount?.total || 0}</span>
            <span className="text-[9px] text-slate-400 block mt-0.5">Students: {stats?.usersCount?.students || 0}</span>
          </div>
        </div>

        {/* Total Tickets */}
        <div className="glass-card p-5 border border-slate-200/60 dark:border-slate-800/80 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center flex-shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Total Complaints</span>
            <span className="text-xl font-black text-slate-800 dark:text-white mt-0.5">{stats?.complaintsCount?.total || 0}</span>
            <span className="text-[9px] text-slate-400 block mt-0.5">Resolved/Closed: {stats?.complaintsCount?.resolved + stats?.complaintsCount?.closed}</span>
          </div>
        </div>

        {/* Active Open complaints */}
        <div className="glass-card p-5 border border-slate-200/60 dark:border-slate-800/80 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center flex-shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Active Backlog</span>
            <span className="text-xl font-black text-slate-800 dark:text-white mt-0.5">{stats?.complaintsCount?.open || 0}</span>
            <span className="text-[9px] text-rose-500 block mt-0.5 font-bold">Unassigned: {stats?.complaintsCount?.pending}</span>
          </div>
        </div>

        {/* Satisfaction Performance SLA */}
        <div className="glass-card p-5 border border-slate-200/60 dark:border-slate-800/80 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center flex-shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Fix Satisfaction</span>
            <span className="text-xl font-black text-slate-800 dark:text-white mt-0.5">{stats?.performance?.satisfactionScore} / 5.0</span>
            <span className="text-[9px] text-slate-400 block mt-0.5">Avg Resolution: {stats?.performance?.avgResolutionTimeDays} Days</span>
          </div>
        </div>
      </div>

      {/* Area charts and logs panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Trend AreaChart Recharts */}
        <div className="lg:col-span-2 glass-card p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm">
          <h2 className="font-bold text-sm text-slate-800 dark:text-white mb-4">Submission & Resolution Trends</h2>
          
          <div className="w-full h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSubmitted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorResolved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#cbd5e1" className="dark:stroke-slate-800" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
                <Area type="monotone" name="Submitted Issues" dataKey="submitted" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorSubmitted)" />
                <Area type="monotone" name="Resolved Issues" dataKey="resolved" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorResolved)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Audit log events feed */}
        <div className="glass-card p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm flex flex-col h-[350px]">
          <h2 className="font-bold text-sm text-slate-800 dark:text-white mb-4">Recent Audit Activity</h2>
          
          <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3.5 pr-1">
            {activities.length === 0 ? (
              <div className="text-center py-16 text-xs text-slate-400">No system events logged.</div>
            ) : (
              activities.map((act) => (
                <div key={act._id} className="text-[11px] border-b pb-2.5 dark:border-slate-800 space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="font-extrabold text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/40 px-2 py-0.5 rounded text-[9px] uppercase tracking-wide">
                      {act.action}
                    </span>
                    <span className="text-[9px] text-slate-400">
                      {new Date(act.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">{act.description}</p>
                  <span className="text-[9px] text-slate-400 block font-semibold">
                    By: {act.user?.fullName || 'System Automated'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Departments breakdown workload table */}
      <div className="glass-card p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm space-y-4">
        <h2 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-1.5">
          <Building2 className="w-4 h-4 text-brand-600 dark:text-brand-400" /> Department SLA Workloads
        </h2>

        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[9px] tracking-wider">
                <th className="py-3 px-4 font-bold">Department Name</th>
                <th className="py-3 px-4 font-bold">HOD / Leader</th>
                <th className="py-3 px-4 font-bold">Total Cases</th>
                <th className="py-3 px-4 font-bold">Awaiting Action</th>
                <th className="py-3 px-4 font-bold">In Progress</th>
                <th className="py-3 px-4 font-bold">Resolved</th>
                <th className="py-3 px-4 font-bold text-right">Fix Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {depts.map((dept) => (
                <tr key={dept.name} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-200">{dept.name}</td>
                  <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{dept.head || 'Unassigned'}</td>
                  <td className="py-3 px-4 font-semibold">{dept.totalComplaints}</td>
                  <td className="py-3 px-4 text-amber-500 font-semibold">{dept.pendingComplaints}</td>
                  <td className="py-3 px-4 text-blue-500 font-semibold">{dept.inProgressComplaints}</td>
                  <td className="py-3 px-4 text-emerald-500 font-semibold">{dept.resolvedComplaints}</td>
                  <td className="py-3 px-4 text-right font-bold text-slate-700 dark:text-slate-300">
                    {dept.resolutionRate}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default AdminDashboard;
