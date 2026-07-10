import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Clock, Activity, Award, CheckCircle, ArrowRight, User, MapPin } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../services/api';

const StaffDashboard = () => {
  const { user } = useAuth();
  const { notifications } = useSocket();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchStaffData = async () => {
    try {
      const statsRes = await api.get('/analytics/dashboard');
      setStats(statsRes.data);

      const listRes = await api.get('/complaints/staff');
      setComplaints(listRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaffData();
  }, [notifications]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Loading department dashboard...</p>
      </div>
    );
  }

  const assignedToMe = complaints.filter(c => c.assignedStaff?._id === user._id || c.assignedStaff === user._id);
  const activeUnassigned = complaints.filter(c => c.status === 'submitted' || !c.assignedStaff);

  return (
    <div className="max-w-6xl mx-auto py-6 px-4 space-y-8">
      
      {/* Header Banner */}
      <div className="glass-card p-6 border border-slate-200/50 dark:border-slate-800 shadow-sm relative overflow-hidden bg-gradient-to-r from-brand-600/5 to-transparent">
        <div className="relative z-10">
          <h1 className="text-2xl font-black text-slate-800 dark:text-white leading-tight">
            Staff Workspace: <span className="text-brand-600 dark:text-brand-400">{user?.department || 'Facilities Desk'}</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            Resolve assigned issues and submit resolution proof images to notify students.
          </p>
        </div>
      </div>

      {/* Analytics widgets */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Workload */}
        <div className="glass-card p-5 border border-slate-200/60 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center flex-shrink-0">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Total Cases</span>
            <span className="text-xl font-black text-slate-800 dark:text-white mt-0.5">{stats?.total || 0}</span>
          </div>
        </div>

        {/* Pending Action */}
        <div className="glass-card p-5 border border-slate-200/60 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center flex-shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Awaiting Action</span>
            <span className="text-xl font-black text-slate-800 dark:text-white mt-0.5">{stats?.pending || 0}</span>
          </div>
        </div>

        {/* In Progress */}
        <div className="glass-card p-5 border border-slate-200/60 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center flex-shrink-0">
            <Activity className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">In Progress</span>
            <span className="text-xl font-black text-slate-800 dark:text-white mt-0.5">{stats?.inProgress || 0}</span>
          </div>
        </div>

        {/* Completion Rate */}
        <div className="glass-card p-5 border border-slate-200/60 dark:border-slate-800 shadow-sm flex items-center gap-4 bg-gradient-to-br from-emerald-500/5 to-transparent">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center flex-shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Fix SLA Rate</span>
            <span className="text-xl font-black text-slate-800 dark:text-white mt-0.5">{stats?.completionRate || 0}%</span>
          </div>
        </div>
      </div>

      {/* Assigned list */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Personal assigned tickets */}
        <div className="space-y-4">
          <h2 className="text-base font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-brand-600 dark:text-brand-400" /> Assigned to Me ({assignedToMe.length})
          </h2>

          {assignedToMe.length === 0 ? (
            <div className="glass-card p-12 border text-center text-slate-400 text-xs">
              No individual complaints assigned. Check the department queue to claim new tasks.
            </div>
          ) : (
            <div className="space-y-3">
              {assignedToMe.map(comp => (
                <div
                  key={comp._id}
                  onClick={() => navigate(`/staff/complaints/${comp._id}`)}
                  className="glass-card p-5 border hover:border-brand-500/30 transition shadow-sm cursor-pointer space-y-3"
                >
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <span className="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400 tracking-wider bg-indigo-50 dark:bg-indigo-950/30 px-2 py-0.5 rounded">
                        {comp.complaintId}
                      </span>
                      <h3 className="text-sm font-bold text-slate-800 dark:text-white mt-1.5">{comp.title}</h3>
                    </div>
                    <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded ${
                      comp.priority === 'critical' ? 'bg-red-100 text-red-700' :
                      comp.priority === 'high' ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {comp.priority}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-[10px] text-slate-400 border-t pt-2 dark:border-slate-800">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{comp.location}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5" />
                      <span>{comp.studentReference?.fullName}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Department unassigned queues */}
        <div className="space-y-4">
          <h2 className="text-base font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-amber-500" /> Awaiting Claim / Assign ({activeUnassigned.length})
          </h2>

          {activeUnassigned.length === 0 ? (
            <div className="glass-card p-12 border text-center text-slate-400 text-xs">
              No unassigned issues in department queue. Good job!
            </div>
          ) : (
            <div className="space-y-3">
              {activeUnassigned.map(comp => (
                <div
                  key={comp._id}
                  onClick={() => navigate(`/staff/complaints/${comp._id}`)}
                  className="glass-card p-5 border hover:border-brand-500/30 transition shadow-sm cursor-pointer space-y-3 bg-gradient-to-br from-amber-500/5 to-transparent"
                >
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <span className="text-[10px] font-extrabold text-amber-600 dark:text-amber-400 tracking-wider bg-amber-50 dark:bg-amber-950/30 px-2 py-0.5 rounded">
                        {comp.complaintId}
                      </span>
                      <h3 className="text-sm font-bold text-slate-800 dark:text-white mt-1.5">{comp.title}</h3>
                    </div>
                    <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded ${
                      comp.priority === 'critical' ? 'bg-red-100 text-red-700' :
                      comp.priority === 'high' ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {comp.priority}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-[10px] text-slate-400 border-t pt-2 dark:border-slate-800">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{comp.location}</span>
                    </div>
                    <span className="text-[9px] font-extrabold uppercase text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded ml-auto">
                      Claim Now <ArrowRight className="w-3 h-3 inline-block ml-0.5" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default StaffDashboard;
