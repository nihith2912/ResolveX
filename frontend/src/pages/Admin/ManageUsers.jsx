import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Users, UserPlus, ShieldAlert, Check, X, ToggleLeft, ToggleRight, Mail, Phone, Lock, Sparkles, Building2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';

const DEPARTMENTS = [
  'IT Department', 'Hostel & Facilities', 'Cafeteria Services', 'Academic Facilities'
];

const ManageUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  const fetchUsers = async () => {
    try {
      const { data } = await api.get('/auth/users');
      setUsers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleStatus = async (id, currentStatus, name) => {
    const confirmation = window.confirm(
      `Are you sure you want to ${currentStatus ? 'deactivate' : 'activate'} the account of ${name}?`
    );
    if (!confirmation) return;

    try {
      await api.put(`/auth/users/${id}/status`);
      setUsers((prev) =>
        prev.map((u) => (u._id === id ? { ...u, isActive: !u.isActive } : u))
      );
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating user status.');
    }
  };

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      await api.post('/auth/register', {
        fullName: data.fullName,
        email: data.email,
        phoneNumber: data.phoneNumber,
        role: data.role,
        department: data.role === 'staff' ? data.department : undefined,
        password: data.password,
      });

      alert('Staff/Admin account registered successfully!');
      setShowAddModal(false);
      reset();
      fetchUsers(); // Refresh list
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Loading user accounts...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto py-6 px-4 space-y-6">
      
      {/* Header bar */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-xl font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-brand-600 dark:text-brand-400" /> User Accounts Directory
          </h1>
          <p className="text-xs text-slate-400">Deactivate accounts, create staff operators, and manage portal authorizations.</p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold text-xs shadow flex items-center gap-1.5 interactive-btn"
        >
          <UserPlus className="w-4 h-4" /> Add Staff Account
        </button>
      </div>

      {/* Grid list users */}
      <div className="glass-card p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[9px] tracking-wider">
                <th className="py-3 px-4 font-bold">Full Name</th>
                <th className="py-3 px-4 font-bold">Email</th>
                <th className="py-3 px-4 font-bold">Role</th>
                <th className="py-3 px-4 font-bold">Department / Student ID</th>
                <th className="py-3 px-4 font-bold">Active Status</th>
                <th className="py-3 px-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {users.map((item) => (
                <tr key={item._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-slate-800 dark:text-slate-200">
                    <div className="flex items-center gap-3">
                      <img
                        src={item.profileImage || 'https://api.dicebear.com/7.x/adventurer/svg?seed=' + item.fullName}
                        alt="Avatar"
                        className="w-8 h-8 rounded-full border bg-white"
                      />
                      <span>{item.fullName}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">{item.email}</td>
                  <td className="py-3.5 px-4">
                    <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded ${
                      item.role === 'admin' ? 'bg-indigo-100 text-indigo-700' :
                      item.role === 'staff' ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {item.role}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-600 dark:text-slate-400">
                    {item.role === 'student' ? item.studentId || 'N/A' : item.department || 'General Admin'}
                  </td>
                  <td className="py-3.5 px-4 font-bold">
                    <span className={`inline-flex items-center gap-1 text-[10px] ${
                      item.isActive ? 'text-emerald-500' : 'text-rose-500'
                    }`}>
                      {item.isActive ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                      {item.isActive ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => handleToggleStatus(item._id, item.isActive, item.fullName)}
                      className={`text-[10px] font-extrabold uppercase px-3 py-1.5 rounded-lg border transition interactive-btn ${
                        item.isActive
                          ? 'border-rose-200 text-rose-500 hover:bg-rose-50 dark:border-rose-900/30 dark:hover:bg-rose-950/30'
                          : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-900/30 dark:hover:bg-emerald-950/30'
                      }`}
                    >
                      {item.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Staff Account Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-900 border p-6 rounded-2xl max-w-md w-full relative shadow-xl space-y-4"
            >
              <button
                onClick={() => setShowAddModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>

              <div>
                <h3 className="font-extrabold text-base text-slate-800 dark:text-white">Create Staff Operator</h3>
                <p className="text-[11px] text-slate-400">Register new handlers for campus support routing.</p>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {/* Full name */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Full Name</label>
                  <input
                    type="text"
                    placeholder="Operator Full Name"
                    {...register('fullName', { required: 'Name is required' })}
                    className="custom-input bg-white dark:bg-slate-900"
                  />
                  {errors.fullName && <span className="text-[10px] text-rose-500">{errors.fullName.message}</span>}
                </div>

                {/* Grid Email and Phone */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5 text-xs">Email</label>
                    <input
                      type="email"
                      placeholder="name@resolvex.edu"
                      {...register('email', { required: 'Email is required' })}
                      className="custom-input bg-white dark:bg-slate-900"
                    />
                    {errors.email && <span className="text-[10px] text-rose-500">{errors.email.message}</span>}
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5 text-xs">Phone</label>
                    <input
                      type="text"
                      placeholder="+919988..."
                      {...register('phoneNumber')}
                      className="custom-input bg-white dark:bg-slate-900"
                    />
                  </div>
                </div>

                {/* Role and Department mapping */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5 text-xs">User Role</label>
                    <select {...register('role')} className="custom-input bg-white dark:bg-slate-900">
                      <option value="staff">Staff Member</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5 text-xs">Allocated Dept</label>
                    <select {...register('department')} className="custom-input bg-white dark:bg-slate-900">
                      {DEPARTMENTS.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Password</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    {...register('password', { required: 'Password is required' })}
                    className="custom-input bg-white dark:bg-slate-900"
                  />
                  {errors.password && <span className="text-[10px] text-rose-500">{errors.password.message}</span>}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold text-xs shadow transition interactive-btn"
                >
                  {submitting ? 'Creating...' : 'Register Operator'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default ManageUsers;
