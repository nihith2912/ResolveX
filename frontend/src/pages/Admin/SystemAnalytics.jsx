import React, { useState, useEffect } from 'react';
import { BarChart3, FileSpreadsheet, FileText, Calendar, Filter, Sparkles, TrendingUp, ShieldAlert, Award } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from 'recharts';
import api from '../../services/api';

const CATEGORIES = [
  'Hostel', 'Classroom', 'WiFi & Internet', 'Library', 'Laboratory',
  'Transportation', 'Cafeteria', 'Water Supply', 'Electricity', 'Security',
  'Sanitation', 'Sports Facilities', 'Parking', 'Medical Facilities', 'Other'
];

const COLORS = ['#6366f1', '#4f46e5', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

const SystemAnalytics = () => {
  const [categoriesData, setCategoriesData] = useState([]);
  const [performanceStats, setPerformanceStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  // Exporter Filter States
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const fetchAnalytics = async () => {
    try {
      const catRes = await api.get('/analytics/categories');
      setCategoriesData(catRes.data);

      const statsRes = await api.get('/analytics/dashboard');
      setPerformanceStats(statsRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const handleExport = async (format) => {
    setExporting(true);
    try {
      const response = await api.get('/analytics/export', {
        params: {
          format,
          status: statusFilter,
          category: categoryFilter,
          priority: priorityFilter,
        },
        responseType: 'blob', // Receive raw binary files data
      });

      const mimeType = format === 'pdf' ? 'application/pdf' : 'text/csv';
      const blob = new Blob([response.data], { type: mimeType });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `ResolveX_${format.toUpperCase()}_Report_${Date.now()}.${format}`;
      link.click();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      console.error('Export error:', err);
      alert('Failed to generate export file. Verify filters and try again.');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Compiling campus analytics dataset...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto py-6 px-4 space-y-8">
      
      {/* Header */}
      <div>
        <h1 className="text-xl font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-brand-600 dark:text-brand-400" /> Analytical Reports & Audits
        </h1>
        <p className="text-xs text-slate-400">Generate compliance spreadsheets, evaluate department performance, and export data feeds.</p>
      </div>

      {/* Analytical charts & performance cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Category distribution Recharts */}
        <div className="lg:col-span-2 glass-card p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm">
          <h3 className="font-bold text-sm text-slate-800 dark:text-white mb-4">Total Incidents by Category</h3>
          
          {categoriesData.length === 0 ? (
            <div className="text-center py-20 text-xs text-slate-400">No category statistics available.</div>
          ) : (
            <div className="w-full h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoriesData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#cbd5e1" className="dark:stroke-slate-800" />
                  <XAxis dataKey="category" tick={{ fontSize: 9 }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 9 }} stroke="#94a3b8" />
                  <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                  <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]}>
                    {categoriesData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* SLA Performance metrics */}
        <div className="glass-card p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm space-y-6">
          <h3 className="font-bold text-sm text-slate-800 dark:text-white border-b pb-2 dark:border-slate-800">
            Resolution SLA Indicators
          </h3>

          <div className="space-y-4">
            {/* Avg speed */}
            <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl">
              <div>
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Average Resolution Time</span>
                <span className="text-lg font-black text-slate-800 dark:text-white">
                  {performanceStats?.performance?.avgResolutionTimeDays || '0.0'} Days
                </span>
              </div>
              <TrendingUp className="w-8 h-8 text-indigo-500/20" />
            </div>

            {/* Satisfaction Index */}
            <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl">
              <div>
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Satisfaction Score</span>
                <span className="text-lg font-black text-slate-800 dark:text-white">
                  {performanceStats?.performance?.satisfactionScore || '5.0'} / 5.0
                </span>
              </div>
              <Award className="w-8 h-8 text-emerald-500/20" />
            </div>

            {/* Backlog ratio */}
            <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl">
              <div>
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Active Backlog</span>
                <span className="text-lg font-black text-slate-800 dark:text-white">
                  {performanceStats?.complaintsCount?.open || 0} Open Tickets
                </span>
              </div>
              <ShieldAlert className="w-8 h-8 text-rose-500/20" />
            </div>
          </div>
        </div>

      </div>

      {/* Reports exporting filters & buttons */}
      <div className="glass-card p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm space-y-5">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-brand-600 dark:text-brand-400" />
          <h2 className="font-extrabold text-sm text-slate-800 dark:text-white uppercase tracking-wider">
            Export Data Customization
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Status */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1.5">Status Filter</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="custom-input bg-white dark:bg-slate-900"
            >
              <option value="">All Statuses</option>
              <option value="submitted">Submitted (Unassigned)</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          {/* Category */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1.5">Category Filter</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="custom-input bg-white dark:bg-slate-900"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Priority */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1.5">Priority Filter</label>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="custom-input bg-white dark:bg-slate-900"
            >
              <option value="">All Priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
        </div>

        {/* Exporter Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-3 border-t dark:border-slate-800">
          <button
            onClick={() => handleExport('csv')}
            disabled={exporting}
            className="flex-1 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow flex items-center justify-center gap-2 interactive-btn"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export Spreadsheet (.CSV)
          </button>
          <button
            onClick={() => handleExport('pdf')}
            disabled={exporting}
            className="flex-1 py-3.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow flex items-center justify-center gap-2 interactive-btn"
          >
            <FileText className="w-4 h-4" /> Export PDF Summary Report (.PDF)
          </button>
        </div>
      </div>

    </div>
  );
};

export default SystemAnalytics;
