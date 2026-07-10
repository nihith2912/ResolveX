import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { Sparkles, MapPin, Upload, HelpCircle, FileText, QrCode, AlertCircle, AlertTriangle, Lightbulb } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';

const CATEGORIES = [
  'Hostel', 'Classroom', 'WiFi & Internet', 'Library', 'Laboratory',
  'Transportation', 'Cafeteria', 'Water Supply', 'Electricity', 'Security',
  'Sanitation', 'Sports Facilities', 'Parking', 'Medical Facilities', 'Other'
];

const SubmitComplaint = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [fileList, setFileList] = useState([]);
  const [showQrModal, setShowQrModal] = useState(false);
  
  // States to render AI results post submission
  const [aiReport, setAiReport] = useState(null);
  const [duplicates, setDuplicates] = useState([]);
  const [successComplaintId, setSuccessComplaintId] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm();

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    
    // Validate file sizes and formats
    const validated = [];
    for (const file of files) {
      const isLt10M = file.size / 1024 / 1024 < 10;
      const isAllowedFormat = /\.(jpg|jpeg|png|webp|pdf)$/i.test(file.name);
      
      if (!isLt10M) {
        alert(`File ${file.name} exceeds the 10 MB limit.`);
        continue;
      }
      if (!isAllowedFormat) {
        alert(`File ${file.name} is not in an allowed format (JPG, PNG, WEBP, PDF).`);
        continue;
      }
      validated.push(file);
    }
    setFileList((prev) => [...prev, ...validated]);
  };

  const removeFile = (index) => {
    setFileList((prev) => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (data) => {
    setLoading(true);
    setAiReport(null);
    setDuplicates([]);
    
    const formData = new FormData();
    formData.append('title', data.title);
    formData.append('description', data.description);
    formData.append('location', data.location);
    if (data.category) {
      formData.append('selectedCategory', data.category);
    }

    fileList.forEach((file) => {
      formData.append('images', file);
    });

    try {
      const response = await api.post('/complaints', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      
      const resData = response.data;
      setSuccessComplaintId(resData.complaint._id);
      
      // If duplicates detected or AI report generated, show confirmation dashboard overlay
      setAiReport({
        category: resData.complaint.category,
        priority: resData.complaint.priority,
        summary: resData.aiSummary,
        suggestion: resData.aiSuggestion,
        serialId: resData.complaint.complaintId
      });
      
      if (resData.duplicates && resData.duplicates.length > 0) {
        setDuplicates(resData.duplicates);
      }
      
      reset();
      setFileList([]);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Error occurred during complaint submission.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-6 px-4">
      {/* Banner */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800 dark:text-white">Submit Campus Complaint</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Report issues in real-time. Our AI engine will auto-triage and route your ticket.</p>
        </div>
        <button
          onClick={() => setShowQrModal(true)}
          className="p-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-2 text-xs font-semibold interactive-btn border border-slate-200 dark:border-slate-800"
        >
          <QrCode className="w-4 h-4 text-brand-600 dark:text-brand-400" />
          QR Submission
        </button>
      </div>

      {/* Main submission screen */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Form panel */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card p-6 border border-slate-200/60 dark:border-slate-800 shadow-md">
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5 uppercase">
                  Complaint Title
                </label>
                <input
                  type="text"
                  placeholder="Summarize the issue in a few words..."
                  {...register('title', { required: 'Complaint title is required' })}
                  className="custom-input"
                />
                {errors.title && (
                  <span className="text-[10px] text-rose-500 mt-1 block font-semibold">{errors.title.message}</span>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5 uppercase">
                  Detailed Description
                </label>
                <textarea
                  rows={5}
                  placeholder="Provide details about the issue (e.g. equipment number, specific floor room number, times observed)..."
                  {...register('description', { required: 'Description details are required' })}
                  className="custom-input resize-none"
                />
                {errors.description && (
                  <span className="text-[10px] text-rose-500 mt-1 block font-semibold">{errors.description.message}</span>
                )}
              </div>

              {/* Grid Location and Category Override */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Location */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5 uppercase">
                    Campus Location
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="e.g. Block C Hostel, Room 304"
                      {...register('location', { required: 'Location details are required' })}
                      className="custom-input pl-10"
                    />
                  </div>
                  {errors.location && (
                    <span className="text-[10px] text-rose-500 mt-1 block font-semibold">{errors.location.message}</span>
                  )}
                </div>

                {/* Category overriding */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5 uppercase">
                    Category (Optional Override)
                  </label>
                  <select {...register('category')} className="custom-input">
                    <option value="">Auto-Detect Category (AI)</option>
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* File Attachment Dropzone */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5 uppercase">
                  Attachments (JPG, PNG, WEBP, PDF - Max 10MB)
                </label>
                <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center hover:bg-slate-50 dark:hover:bg-slate-800/20 cursor-pointer relative transition-all duration-200">
                  <input
                    type="file"
                    multiple
                    onChange={handleFileChange}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <Upload className="w-8 h-8 mx-auto text-slate-400 mb-2" />
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Click to upload files</p>
                  <p className="text-[10px] text-slate-400 mt-1">PNG, JPG, WEBP or PDF formats supported</p>
                </div>

                {/* File list rendering */}
                {fileList.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {fileList.map((file, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs"
                      >
                        <div className="flex items-center gap-2 overflow-hidden mr-4">
                          <FileText className="w-4 h-4 text-brand-500 flex-shrink-0" />
                          <span className="truncate font-medium">{file.name}</span>
                          <span className="text-[10px] text-slate-400 flex-shrink-0">
                            ({(file.size / 1024 / 1024).toFixed(2)} MB)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFile(index)}
                          className="text-rose-500 font-bold hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold text-sm shadow-md transition flex items-center justify-center gap-2 interactive-btn"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Submit Issue with AI Triage
                  </>
                )}
              </button>
            </form>

          </div>
        </div>

        {/* Info panel */}
        <div className="space-y-6">
          <div className="glass-card p-6 border border-slate-200/60 dark:border-slate-800/60 shadow-sm">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white mb-3">AI Triage Information</h3>
            <ul className="space-y-3 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              <li className="flex gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-1.5 flex-shrink-0" />
                <span>**Categorization**: Our models scan keywords to assign complaints directly to the correct repair departments.</span>
              </li>
              <li className="flex gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-1.5 flex-shrink-0" />
                <span>**Priority Rating**: Urgent safety hazards or outages (e.g. sparking wires) automatically escalate to Critical status.</span>
              </li>
              <li className="flex gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-1.5 flex-shrink-0" />
                <span>**Duplicate Scanner**: Alerts you if fellow students already logged the same breakdown in your hall or laboratory.</span>
              </li>
            </ul>
          </div>

          <div className="glass-card p-6 border border-slate-200/60 dark:border-slate-800/60 shadow-sm bg-gradient-to-br from-brand-500/5 to-transparent">
            <h3 className="font-bold text-sm text-brand-600 dark:text-brand-400 mb-2 flex items-center gap-1.5">
              <Lightbulb className="w-4 h-4" /> Standard Routing Guidelines
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              For security incidents, water flooding, power outages, and CAFETERIA hazards, leave the category empty to let the system direct immediate staff support.
            </p>
          </div>
        </div>
      </div>

      {/* AI Triage and Duplicate Results Feedback Overlay Modal */}
      <AnimatePresence>
        {aiReport && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xl space-y-5"
            >
              <div className="flex items-center gap-3 text-emerald-600 dark:text-emerald-400 font-bold border-b pb-3 dark:border-slate-800">
                <AlertCircle className="w-5 h-5" />
                <span>Complaint Submitted: {aiReport.serialId}</span>
              </div>

              {/* AI Categorization feedback */}
              <div className="grid grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-800/30 p-4 rounded-xl">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase block">Category Predicted</span>
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{aiReport.category}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase block">Priority Urgency</span>
                  <span className={`text-xs font-bold uppercase px-2 py-0.5 rounded inline-block mt-1 ${
                    aiReport.priority === 'critical' ? 'bg-red-100 text-red-700' :
                    aiReport.priority === 'high' ? 'bg-orange-100 text-orange-700' :
                    aiReport.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {aiReport.priority}
                  </span>
                </div>
              </div>

              {/* AI Troubleshooting Suggestion */}
              <div className="flex gap-3 p-4 bg-indigo-50/40 border border-indigo-100/50 dark:bg-indigo-950/10 dark:border-indigo-900/30 rounded-xl text-xs">
                <Lightbulb className="w-5 h-5 text-indigo-600 dark:text-indigo-400 flex-shrink-0" />
                <div>
                  <h4 className="font-bold text-indigo-800 dark:text-indigo-300">Smart AI Suggestion:</h4>
                  <p className="text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">{aiReport.suggestion}</p>
                </div>
              </div>

              {/* Duplicate warnings panel */}
              {duplicates.length > 0 && (
                <div className="p-4 bg-amber-50/40 border border-amber-100/50 dark:bg-amber-950/10 dark:border-amber-900/30 rounded-xl space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-400">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <span>Potential Duplicate Complaints Detected!</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Other students reported similar incidents at this location in the last 7 days:</p>
                  
                  <div className="space-y-1.5 max-h-32 overflow-y-auto custom-scrollbar">
                    {duplicates.map((dup) => (
                      <div key={dup.complaintId} className="flex justify-between items-center text-[10px] bg-white dark:bg-slate-800/40 border p-2 rounded-lg">
                        <span><strong>{dup.complaintId}</strong>: {dup.title} ({dup.studentName})</span>
                        <span className="font-bold text-amber-600 dark:text-amber-400">Match: {dup.similarity}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Footer controls */}
              <div className="flex gap-3 pt-3 border-t dark:border-slate-800">
                <button
                  onClick={() => navigate(`/complaints/${successComplaintId}`)}
                  className="flex-1 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow interactive-btn text-center"
                >
                  Track Complaint Timeline
                </button>
                <button
                  onClick={() => setAiReport(null)}
                  className="px-4 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold interactive-btn"
                >
                  File Another Issue
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* QR Code Submission Simulation Modal */}
      <AnimatePresence>
        {showQrModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-900 border p-6 rounded-2xl max-w-sm w-full text-center relative shadow-xl"
            >
              <button
                onClick={() => setShowQrModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="font-bold text-slate-800 dark:text-white mb-2">QR Code Submission</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                Scan this QR code with any mobile device camera to open the instant, mobile-optimized submission form for this campus zone.
              </p>

              {/* Simulated QR Code using Dicebear or a placeholder svg block */}
              <div className="w-48 h-48 mx-auto bg-slate-50 border border-slate-200/60 p-3 rounded-2xl dark:bg-slate-800 dark:border-slate-800 flex items-center justify-center shadow-inner">
                <svg className="w-40 h-40 text-slate-800 dark:text-slate-100" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M3 3h6v6H3V3zm2 2v2h2V5H5zm8-2h6v6h-6V3zm2 2v2h2V5h-2zM3 13h6v6H3v-6zm2 2v2h2v-2H5zm13-2h4v2h-4v-2zm2 2h2v4h-2v-4zm-2 2h2v2h-2v-2zm-2-2h2v4h-2v-4zm-2-2h4v2h-4v-2zm2 4h2v2h-2v-2zm-6-6h2v2h-2v-2zm2 2h2v2h-2v-2zm-2 2h2v2h-2v-2zm2 2h2v2h-2v-2zm-2-6V9h-2V7h2v2zm2-4h2v2h-2V5zm-8 8h2v2H7v-2zm4 2h2v2h-2v-2zm-4 2h2v2H7v-2zm4 2h2v2h-2v-2z"/>
                </svg>
              </div>

              <span className="text-[10px] text-brand-600 dark:text-brand-400 font-bold block mt-6 tracking-widest uppercase bg-brand-50 dark:bg-brand-950/40 py-1.5 rounded-lg">
                Zone Ref: RX-CAMPUS-CENTRAL
              </span>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default SubmitComplaint;
