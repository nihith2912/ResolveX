import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, ArrowLeft, ArrowUpDown, Inbox, Clock, Calendar } from 'lucide-react';
import api from '../../services/api';

const CATEGORIES = [
  'Hostel', 'Classroom', 'WiFi & Internet', 'Library', 'Laboratory',
  'Transportation', 'Cafeteria', 'Water Supply', 'Electricity', 'Security',
  'Sanitation', 'Sports Facilities', 'Parking', 'Medical Facilities', 'Other'
];

const ComplaintHistory = () => {
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const fetchHistory = async () => {
    try {
      const { data } = await api.get('/complaints/student');
      setComplaints(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Loading your complaint logs...</p>
      </div>
    );
  }

  // Filter complaints based on user input
  const filteredComplaints = complaints.filter((comp) => {
    const matchesSearch =
      comp.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      comp.complaintId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      comp.location.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === '' || comp.status === statusFilter;
    const matchesPriority = priorityFilter === '' || comp.priority === priorityFilter;
    const matchesCategory = categoryFilter === '' || comp.category === categoryFilter;

    return matchesSearch && matchesStatus && matchesPriority && matchesCategory;
  });

  return (
    <div className="max-w-6xl mx-auto py-6 px-4 space-y-6">
      
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/dashboard')}
          className="p-2.5 rounded-xl border hover:bg-slate-100 dark:border-slate-800 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 interactive-btn"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-xl font-extrabold text-slate-800 dark:text-white">My Complaints History</h1>
          <p className="text-xs text-slate-400">Search and filter through all your submitted campus requests.</p>
        </div>
      </div>

      {/* Filter Toolbar controls */}
      <div className="glass-card p-4 border border-slate-200/60 dark:border-slate-800 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-end">
        {/* Search */}
        <div className="lg:col-span-2">
          <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1.5">
            Search Term
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by ID, title, or location..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="custom-input pl-10"
            />
          </div>
        </div>

        {/* Status */}
        <div>
          <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1.5">
            Filter Status
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="custom-input"
          >
            <option value="">All Statuses</option>
            <option value="submitted">Submitted</option>
            <option value="assigned">Assigned</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
        </div>

        {/* Priority */}
        <div>
          <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1.5">
            Filter Priority
          </label>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="custom-input"
          >
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>

        {/* Category */}
        <div>
          <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1.5">
            Filter Category
          </label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="custom-input"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* List results */}
      {filteredComplaints.length === 0 ? (
        <div className="glass-card p-16 border border-slate-200/60 dark:border-slate-800 text-center">
          <Inbox className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No complaints matching filters</p>
          <p className="text-xs text-slate-400 mt-1">Try clearing filters or adjusting your search term.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredComplaints.map((comp) => (
            <div
              key={comp._id}
              onClick={() => navigate(`/complaints/${comp._id}`)}
              className="glass-card p-5 border border-slate-200/60 dark:border-slate-800 hover:border-brand-500/30 dark:hover:border-brand-500/30 transition shadow-sm cursor-pointer space-y-4"
            >
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <span className="text-[10px] font-extrabold text-brand-600 dark:text-brand-400 tracking-wider bg-brand-50 dark:bg-brand-950/40 px-2 py-0.5 rounded">
                    {comp.complaintId}
                  </span>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-white mt-1.5">{comp.title}</h3>
                </div>

                <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded ${
                  comp.status === 'submitted' ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400' :
                  comp.status === 'assigned' ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/30 dark:text-orange-400' :
                  comp.status === 'in_progress' ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400' :
                  comp.status === 'resolved' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400' :
                  'bg-slate-100 text-slate-600 dark:bg-slate-800'
                }`}>
                  {comp.status}
                </span>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed bg-slate-50 dark:bg-slate-900/40 p-2.5 rounded-xl">
                {comp.description}
              </p>

              <div className="flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t dark:border-slate-800">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{new Date(comp.createdDate).toLocaleDateString()}</span>
                </div>
                
                <span className={`font-extrabold uppercase px-1.5 py-0.5 rounded border ${
                  comp.priority === 'critical' ? 'border-red-200 bg-red-50 text-red-600' :
                  comp.priority === 'high' ? 'border-orange-200 bg-orange-50 text-orange-600' :
                  comp.priority === 'medium' ? 'border-yellow-200 bg-yellow-50 text-yellow-600' :
                  'border-slate-200 bg-slate-50 text-slate-500'
                }`}>
                  {comp.priority}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ComplaintHistory;
