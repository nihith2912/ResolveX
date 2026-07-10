import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Clock, Tag, MapPin, AlertCircle, FileText, Send, User, MessageSquare, Star, ArrowLeft, Upload } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import Timeline from '../../components/Timeline';
import api from '../../services/api';

const StaffComplaintDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket } = useSocket();

  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // State for discussion thread comments
  const [message, setMessage] = useState('');
  const chatEndRef = useRef(null);

  // States for status transitions forms
  const [remarks, setRemarks] = useState('');
  const [files, setFiles] = useState([]);
  const [updating, setUpdating] = useState(false);

  const fetchDetails = async () => {
    try {
      const { data } = await api.get(`/complaints/${id}`);
      setComplaint(data);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Error fetching complaint details.');
      navigate('/staff/dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [id]);

  // Connect socket updates room
  useEffect(() => {
    if (!socket || !complaint) return;

    socket.emit('join_complaint', complaint._id);

    socket.on('new_comment', (comment) => {
      setComplaint((prev) => {
        if (!prev) return prev;
        const exists = prev.comments.some((c) => c._id === comment._id);
        if (exists) return prev;
        return {
          ...prev,
          comments: [...prev.comments, comment],
        };
      });
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    });

    return () => {
      socket.emit('leave_complaint', complaint._id);
      socket.off('new_comment');
    };
  }, [socket, complaint?._id]);

  useEffect(() => {
    if (complaint?.comments) {
      chatEndRef.current?.scrollIntoView({ behavior: 'auto' });
    }
  }, [complaint?.comments?.length]);

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;

    try {
      const { data } = await api.post(`/complaints/${complaint._id}/comments`, {
        message: message.trim(),
      });
      setComplaint((prev) => ({
        ...prev,
        comments: [...prev.comments, data],
      }));
      setMessage('');
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Error posting reply.');
    }
  };

  const handleStatusChange = async (targetStatus) => {
    if (targetStatus === 'resolved' && !remarks.trim()) {
      alert('Remarks / Resolution notes are required to resolve a complaint.');
      return;
    }

    setUpdating(true);
    const formData = new FormData();
    formData.append('status', targetStatus);
    formData.append('remarks', remarks);
    
    files.forEach((file) => {
      formData.append('resolutionImages', file);
    });

    try {
      const { data } = await api.put(`/complaints/${complaint._id}/status`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setComplaint(data.complaint);
      setRemarks('');
      setFiles([]);
      alert(`Complaint status successfully updated to '${targetStatus}'.`);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Error updating status.');
    } finally {
      setUpdating(false);
    }
  };

  const handleFileChange = (e) => {
    const list = Array.from(e.target.files);
    setFiles((prev) => [...prev, ...list]);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Loading complaint workspace...</p>
      </div>
    );
  }

  if (!complaint) return null;

  return (
    <div className="max-w-5xl mx-auto py-6 px-4 space-y-6">
      
      {/* Back button */}
      <button
        onClick={() => navigate('/staff/dashboard')}
        className="flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 interactive-btn"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </button>

      {/* Header and Timeline */}
      <div className="glass-card p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-brand-600 dark:text-brand-400 tracking-wider bg-brand-50 dark:bg-brand-950/40 px-2.5 py-0.5 rounded">
                {complaint.complaintId}
              </span>
              <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                Submitted by {complaint.studentReference?.fullName} ({complaint.studentReference?.studentId})
              </span>
            </div>
            <h1 className="text-lg font-black text-slate-800 dark:text-white mt-2">{complaint.title}</h1>
          </div>

          <div className="flex items-center gap-2">
            <span className={`text-[10px] font-extrabold uppercase px-3 py-1 rounded-full ${
              complaint.status === 'submitted' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30' :
              complaint.status === 'assigned' ? 'bg-orange-50 text-orange-600 dark:bg-orange-950/30' :
              complaint.status === 'in_progress' ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/30' :
              complaint.status === 'resolved' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30' :
              'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}>
              {complaint.status}
            </span>
            <span className={`text-[9px] font-extrabold uppercase px-2.5 py-0.5 rounded border ${
              complaint.priority === 'critical' ? 'border-red-200 bg-red-50 text-red-700' :
              complaint.priority === 'high' ? 'border-orange-200 bg-orange-50 text-orange-700' :
              'border-slate-200 bg-slate-50 text-slate-600'
            }`}>
              {complaint.priority}
            </span>
          </div>
        </div>

        <Timeline currentStatus={complaint.status} history={complaint.history} />
      </div>

      {/* Grid details and chat */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Metadata info */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass-card p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm space-y-5">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white border-b pb-2 dark:border-slate-800">
              Student Details
            </h3>

            <div className="space-y-4 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-start gap-2.5">
                <User className="w-4 h-4 text-slate-400 mt-0.5" />
                <div>
                  <span className="font-semibold block text-[10px] uppercase text-slate-400 font-bold">Contact Student</span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    {complaint.studentReference?.fullName}
                  </span>
                  <span className="block mt-0.5 text-slate-400">Phone: {complaint.studentReference?.phoneNumber}</span>
                  <span className="block text-slate-400">Email: {complaint.studentReference?.email}</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 border-t pt-3 dark:border-slate-800">
                <MapPin className="w-4 h-4 text-slate-400 mt-0.5" />
                <div>
                  <span className="font-semibold block text-[10px] uppercase text-slate-400 font-bold">Repair Site</span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">{complaint.location}</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 border-t pt-3 dark:border-slate-800">
                <Tag className="w-4 h-4 text-slate-400 mt-0.5" />
                <div>
                  <span className="font-semibold block text-[10px] uppercase text-slate-400 font-bold">Issue Category</span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">{complaint.category}</span>
                </div>
              </div>
            </div>

            <div className="border-t pt-4 dark:border-slate-800 space-y-2">
              <span className="font-semibold block text-[10px] uppercase text-slate-400">Student Description</span>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-900/40 p-3 rounded-xl">
                {complaint.description}
              </p>
            </div>

            {/* Attachments */}
            {complaint.images && complaint.images.length > 0 && (
              <div className="border-t pt-4 dark:border-slate-800 space-y-2">
                <span className="font-semibold block text-[10px] uppercase text-slate-400">Student Attachments</span>
                <div className="grid grid-cols-2 gap-2">
                  {complaint.images.map((img, idx) => (
                    <a
                      key={idx}
                      href={img.startsWith('http') ? img : `http://localhost:5000${img}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 p-2 bg-slate-50 dark:bg-slate-800 rounded-xl text-[10px] hover:bg-slate-100 transition truncate"
                    >
                      <FileText className="w-3.5 h-3.5 text-brand-500" />
                      View Image
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Action Panel and chat stream */}
        <div className="lg:col-span-2 space-y-6">
          {/* Status update widget */}
          {complaint.status !== 'closed' && complaint.status !== 'resolved' && (
            <div className="glass-card p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm space-y-4 bg-slate-50/50 dark:bg-slate-900/50">
              <h3 className="font-bold text-sm text-slate-800 dark:text-white">Update Maintenance Progress</h3>
              
              {complaint.status === 'submitted' || complaint.status === 'assigned' ? (
                <div className="flex gap-3">
                  <button
                    onClick={() => handleStatusChange('in_progress')}
                    disabled={updating}
                    className="flex-1 py-3.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold text-xs shadow transition interactive-btn"
                  >
                    {updating ? 'Updating...' : 'Accept Ticket & Mark In Progress'}
                  </button>
                </div>
              ) : (
                // In Progress -> Resolved Update form
                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">
                      Resolution Remarks (Proof & description required)
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Describe what was repaired or fixed..."
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      className="custom-input bg-white dark:bg-slate-900 border-slate-200"
                    />
                  </div>

                  {/* Resolution proof image upload */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">
                      Resolution Proof Images (Optional)
                    </label>
                    <input
                      type="file"
                      multiple
                      onChange={handleFileChange}
                      className="text-xs text-slate-400 block file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100"
                    />
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => handleStatusChange('resolved')}
                      disabled={updating}
                      className="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow transition interactive-btn"
                    >
                      {updating ? 'Saving updates...' : 'Mark Issue as RESOLVED'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* If closed, show rating and feedback */}
          {complaint.status === 'closed' && (
            <div className="glass-card p-6 border border-indigo-200 bg-indigo-50/20 dark:border-indigo-900/30 dark:bg-indigo-950/5 shadow-sm space-y-3">
              <h3 className="font-bold text-sm text-indigo-700 dark:text-indigo-400">Student Rating and Feedback</h3>
              
              {/* Star rating info */}
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-5 h-5 ${
                      star <= (complaint.history.find(h => h.action === 'CLOSED')?.description?.match(/\d/)?.[0] || 5)
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-slate-200'
                    }`}
                  />
                ))}
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 italic">
                {complaint.resolutionNotes ? `Student comments: "${complaint.resolutionNotes}"` : 'No additional rating comments left.'}
              </p>
            </div>
          )}

          {/* Support chat comments thread */}
          <div className="glass-card border border-slate-200/60 dark:border-slate-800 shadow-sm flex flex-col h-[400px]">
            <div className="flex items-center gap-2 px-5 py-4 border-b dark:border-slate-800">
              <MessageSquare className="w-4 h-4 text-brand-600 dark:text-brand-400" />
              <h3 className="font-bold text-xs text-slate-800 dark:text-white uppercase tracking-wider">
                Support Discussion Thread
              </h3>
            </div>

            {/* Bubble stream */}
            <div className="flex-1 p-5 overflow-y-auto custom-scrollbar space-y-4">
              {complaint.comments.length === 0 ? (
                <div className="text-center py-16 text-slate-400 text-xs">
                  No replies posted yet. Type a message below to coordinate with the student.
                </div>
              ) : (
                complaint.comments.map((comm) => {
                  const isSelf = comm.sender?._id === user._id || comm.sender === user._id;
                  const senderName = comm.sender?.fullName || 'Portal User';
                  const senderRole = comm.sender?.role || 'student';
                  const avatar = comm.sender?.profileImage || 'https://api.dicebear.com/7.x/adventurer/svg?seed=' + senderName;

                  return (
                    <div
                      key={comm._id}
                      className={`flex gap-3 max-w-[85%] ${isSelf ? 'ml-auto flex-row-reverse' : ''}`}
                    >
                      <img
                        src={avatar}
                        alt="Sender"
                        className="w-8 h-8 rounded-full border bg-white flex-shrink-0"
                      />
                      <div className="space-y-1">
                        <span className={`text-[9px] text-slate-400 block ${isSelf ? 'text-right' : ''}`}>
                          {senderName} ({senderRole})
                        </span>
                        <div
                          className={`p-3 rounded-2xl text-xs leading-relaxed ${
                            isSelf
                              ? 'bg-brand-600 text-white rounded-tr-none'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-tl-none'
                          }`}
                        >
                          <p>{comm.message}</p>
                        </div>
                        <span className={`text-[8px] text-slate-400 block ${isSelf ? 'text-right' : ''}`}>
                          {new Date(comm.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input field */}
            {complaint.status !== 'closed' && (
              <form onSubmit={handlePostComment} className="p-3 border-t dark:border-slate-800 flex gap-2">
                <input
                  type="text"
                  placeholder="Ask the student for specifics or add updates..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="custom-input flex-1 px-4"
                />
                <button
                  type="submit"
                  className="p-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl interactive-btn flex-shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default StaffComplaintDetails;
