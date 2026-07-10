import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Building2, Plus, Edit3, Trash2, X, Users, Settings, Tag } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';

const ALL_CATEGORIES = [
  'Hostel', 'Classroom', 'WiFi & Internet', 'Library', 'Laboratory',
  'Transportation', 'Cafeteria', 'Water Supply', 'Electricity', 'Security',
  'Sanitation', 'Sports Facilities', 'Parking', 'Medical Facilities', 'Other'
];

const ManageDepartments = () => {
  const [departments, setDepartments] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  
  // States to add tags inside modal
  const [selectedCats, setSelectedCats] = useState([]);
  const [selectedStaff, setSelectedStaff] = useState([]);

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const loadData = async () => {
    try {
      const deptsRes = await api.get('/departments');
      setDepartments(deptsRes.data);

      const usersRes = await api.get('/auth/users');
      setStaffList(usersRes.data.filter(u => u.role === 'staff'));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenAdd = () => {
    setEditingDept(null);
    setSelectedCats([]);
    setSelectedStaff([]);
    setShowAddModal(true);
  };

  const handleOpenEdit = (dept) => {
    setEditingDept(dept);
    setSelectedCats(dept.categories || []);
    setSelectedStaff(dept.staffMembers?.map(s => s._id) || []);
    setShowAddModal(true);
  };

  const handleDelete = async (id, name) => {
    const confirm = window.confirm(`Are you sure you want to delete the department '${name}'? This will reset all staff routes.`);
    if (!confirm) return;

    try {
      await api.delete(`/departments/${id}`);
      alert('Department deleted.');
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || 'Delete failed.');
    }
  };

  const handleCatToggle = (cat) => {
    setSelectedCats(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const handleStaffToggle = (staffId) => {
    setSelectedStaff(prev =>
      prev.includes(staffId) ? prev.filter(s => s !== staffId) : [...prev, staffId]
    );
  };

  const onSubmit = async (data) => {
    const payload = {
      name: data.name,
      head: data.head,
      categories: selectedCats,
      staffMembers: selectedStaff
    };

    try {
      if (editingDept) {
        await api.put(`/departments/${editingDept._id}`, payload);
        alert('Department updated successfully.');
      } else {
        await api.post('/departments', payload);
        alert('Department created successfully.');
      }
      setShowAddModal(false);
      reset();
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving department details.');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Loading department structures...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto py-6 px-4 space-y-6">
      
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-xl font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
            <Building2 className="w-6 h-6 text-brand-600 dark:text-brand-400" /> Campus Departments
          </h1>
          <p className="text-xs text-slate-400">Manage SLA categories routing rules and staff member allocations.</p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold text-xs shadow flex items-center gap-1.5 interactive-btn"
        >
          <Plus className="w-4 h-4" /> Create Department
        </button>
      </div>

      {/* Grid of departments */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {departments.map((dept) => (
          <div key={dept._id} className="glass-card p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm space-y-4">
            
            {/* Header info */}
            <div className="flex justify-between items-start border-b pb-3 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-extrabold text-slate-800 dark:text-white">{dept.name}</h3>
                <span className="text-[10px] text-slate-400 block mt-0.5">Leader / HOD: <strong>{dept.head || 'Unassigned'}</strong></span>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => handleOpenEdit(dept)}
                  className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition"
                  title="Edit details"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(dept._id, dept.name)}
                  className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/20 dark:text-rose-400 dark:hover:bg-rose-950/55 transition"
                  title="Delete department"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Categories mapped */}
            <div className="space-y-2">
              <span className="text-[9px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                <Tag className="w-3 h-3 text-slate-400" /> Active Category Mappings
              </span>
              <div className="flex flex-wrap gap-1.5">
                {dept.categories.length === 0 ? (
                  <span className="text-[10px] text-slate-400 italic">No categories mapped. All categories fallback to general routing.</span>
                ) : (
                  dept.categories.map(cat => (
                    <span key={cat} className="text-[9px] font-semibold bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full text-slate-600 dark:text-slate-400">
                      {cat}
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* Staff roster */}
            <div className="space-y-2 pt-2 border-t dark:border-slate-800">
              <span className="text-[9px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                <Users className="w-3 h-3 text-slate-400" /> Assigned Operators ({dept.staffMembers?.length || 0})
              </span>
              <div className="flex flex-wrap gap-2">
                {dept.staffMembers?.length === 0 ? (
                  <span className="text-[10px] text-slate-400 italic">No operators assigned. Admin remains fallback assignee.</span>
                ) : (
                  dept.staffMembers?.map(staff => (
                    <div key={staff._id} className="flex items-center gap-1.5 p-1 bg-brand-50/50 dark:bg-slate-800/40 border border-brand-500/10 rounded-full pr-2 text-[9px] font-bold text-slate-700 dark:text-slate-300">
                      <img
                        src={staff.profileImage || 'https://api.dicebear.com/7.x/adventurer/svg?seed=' + staff.fullName}
                        alt="Staff Avatar"
                        className="w-5 h-5 rounded-full bg-white border border-brand-500/20"
                      />
                      <span>{staff.fullName.split(' ')[0]}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        ))}
      </div>

      {/* Create / Edit Department Modal Dialog */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-900 border p-6 rounded-2xl max-w-xl w-full relative shadow-xl space-y-4"
            >
              <button
                onClick={() => setShowAddModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>

              <div>
                <h3 className="font-extrabold text-base text-slate-800 dark:text-white">
                  {editingDept ? `Modify Department: ${editingDept.name}` : 'Create Campus Department'}
                </h3>
                <p className="text-[11px] text-slate-400">Specify categories routing and operators roles.</p>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {/* Name & HOD */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Department Name</label>
                    <input
                      type="text"
                      defaultValue={editingDept?.name || ''}
                      placeholder="e.g. IT Help Desk"
                      {...register('name', { required: 'Name is required' })}
                      className="custom-input bg-white dark:bg-slate-900"
                    />
                    {errors.name && <span className="text-[10px] text-rose-500">{errors.name.message}</span>}
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Head of Department (HOD)</label>
                    <input
                      type="text"
                      defaultValue={editingDept?.head || ''}
                      placeholder="Dr. Ravi Shanker"
                      {...register('head')}
                      className="custom-input bg-white dark:bg-slate-900"
                    />
                  </div>
                </div>

                {/* Categories multi selector grid */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">
                    Select Mapped Complaint Categories
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 border p-3 rounded-xl dark:border-slate-800 max-h-32 overflow-y-auto custom-scrollbar">
                    {ALL_CATEGORIES.map((cat) => {
                      const selected = selectedCats.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => handleCatToggle(cat)}
                          className={`p-2 rounded-lg border text-[10px] font-bold text-left transition ${
                            selected
                              ? 'bg-brand-50 text-brand-600 border-brand-500 dark:bg-brand-950/40 dark:text-brand-400'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Staff list checkbox list */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">
                    Assign Department Staff Operators
                  </label>
                  <div className="border p-3 rounded-xl dark:border-slate-800 max-h-32 overflow-y-auto custom-scrollbar space-y-2">
                    {staffList.length === 0 ? (
                      <span className="text-[10px] text-slate-400 italic block py-2">Create staff accounts in Users directory first.</span>
                    ) : (
                      staffList.map((staff) => {
                        const selected = selectedStaff.includes(staff._id);
                        return (
                          <div
                            key={staff._id}
                            onClick={() => handleStaffToggle(staff._id)}
                            className={`flex items-center gap-3 p-2 border rounded-xl cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition ${
                              selected ? 'border-brand-500 bg-brand-50/20' : 'dark:border-slate-800'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={selected}
                              onChange={() => {}} // toggles on div click
                              className="accent-brand-600"
                            />
                            <img
                              src={staff.profileImage || 'https://api.dicebear.com/7.x/adventurer/svg?seed=' + staff.fullName}
                              alt="Staff Avatar"
                              className="w-6 h-6 rounded-full bg-white"
                            />
                            <div className="text-[10px] font-bold">
                              <span>{staff.fullName}</span>
                              <span className="block text-[9px] text-slate-400">{staff.email}</span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold text-xs shadow transition interactive-btn"
                >
                  {editingDept ? 'Update Department' : 'Create Department'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default ManageDepartments;
