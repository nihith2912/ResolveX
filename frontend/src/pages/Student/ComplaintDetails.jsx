import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Clock, Tag, MapPin, AlertCircle, FileText, Send, User, CheckCircle2, MessageSquare, Star, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import Timeline from '../../components/Timeline';
import api from '../../services/api';

const ComplaintDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket } = useSocket();
  
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [rating, setRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [closingTicket, setClosingTicket] = useState(false);
  const chatEndRef = useRef(null);

  const fetchComplaintDetails = async () => {
    try {
      const { data } = await api.get(`/complaints/${id}`);
      setComplaint(data);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Error fetching complaint details.');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaintDetails();
  }, [id]);

  // Set up socket listener for live comments
  useEffect(() => {
    if (!socket || !complaint) return;

    socket.emit('join_complaint', complaint._id);

    socket.on('new_comment', (comment) => {
      setComplaint((prev) => {
        if (!prev) return prev;
        // Avoid duplicate comments if sent by self
        const exists = prev.comments.some((c) => c._id === comment._id);
        if (exists) return prev;
        return {
          ...prev,
          comments: [...prev.comments, comment],
        };
      });
      // Scroll chat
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

  const handleCloseComplaint = async (e) => {
    e.preventDefault();
    setClosingTicket(true);
    try {
      const { data } = await api.put(`/complaints/${complaint._id}/close`, {
        rating,
        feedback: feedbackText,
      });
      setComplaint((prev) => ({
        ...prev,
        status: 'closed',
        history: data.complaint.history,
      }));
      alert('Complaint verified and closed. Thank you for your feedback!');
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Error closing complaint ticket.');
    } finally {
      setClosingTicket(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Retrieving ticket updates...</p>
      </div>
    );
  }

  if (!complaint) return null;

  return (
    <div className="max-w-5xl mx-auto py-6 px-4 space-y-6">
      
      {/* Back to Dashboard */}
      <button
        onClick={() => navigate('/dashboard')}
        className="flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 interactive-btn"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </button>

      {/* Header card with ID, status and timeline */}
      <div className="glass-card p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-brand-600 dark:text-brand-400 tracking-wider bg-brand-50 dark:bg-brand-950/40 px-2.5 py-0.5 rounded">
                {complaint.complaintId}
              </span>
              <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                Submitted on {new Date(complaint.createdDate).toLocaleDateString()}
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
              complaint.priority === 'medium' ? 'border-yellow-200 bg-yellow-50 text-yellow-700' :
              'border-slate-200 bg-slate-50 text-slate-600'
            }`}>
              {complaint.priority}
            </span>
          </div>
        </div>

        {/* Timeline tracker */}
        <Timeline currentStatus={complaint.status} history={complaint.history} />
      </div>

      {/* Main Details and Discussion grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Ticket Metadata & description */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass-card p-6 border border-slate-200/60 dark:border-slate-800/60 shadow-sm space-y-5">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white border-b pb-2 dark:border-slate-800">
              Ticket Details
            </h3>

            <div className="space-y-4 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-start gap-2.5">
                <Tag className="w-4 h-4 text-slate-400 mt-0.5" />
                <div>
                  <span className="font-semibold block text-[10px] uppercase text-slate-400">Category</span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">{complaint.category}</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-slate-400 mt-0.5" />
                <div>
                  <span className="font-semibold block text-[10px] uppercase text-slate-400">Location</span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">{complaint.location}</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-slate-400 mt-0.5" />
                <div>
                  <span className="font-semibold block text-[10px] uppercase text-slate-400">Assigned Department</span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    {complaint.assignedDepartment?.name || 'Under Review (Unassigned)'}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <User className="w-4 h-4 text-slate-400 mt-0.5" />
                <div>
                  <span className="font-semibold block text-[10px] uppercase text-slate-400">Assigned Staff</span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    {complaint.assignedStaff?.fullName || 'Awaiting Staff Allocation'}
                  </span>
                </div>
              </div>
            </div>

            <div className="border-t pt-4 dark:border-slate-800 space-y-2">
              <span className="font-semibold block text-[10px] uppercase text-slate-400">Issue Description</span>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-900/40 p-3 rounded-xl">
                {complaint.description}
              </p>
            </div>

            {/* Attachments */}
            {complaint.images && complaint.images.length > 0 && (
              <div className="border-t pt-4 dark:border-slate-800 space-y-2">
                <span className="font-semibold block text-[10px] uppercase text-slate-400">Attachments</span>
                <div className="grid grid-cols-2 gap-2">
                  {complaint.images.map((img, index) => {
                    const isPdf = img.toLowerCase().endsWith('.pdf');
                    return (
                      <a
                        key={index}
                        href={img.startsWith('http') ? img : `http://localhost:5000${img}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 p-2 bg-slate-50 dark:bg-slate-800 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition"
                      >
                        <FileText className="w-4 h-4 text-brand-500" />
                        <span className="text-[10px] truncate max-w-[80px]">
                          {isPdf ? 'PDF Report' : 'Evidence Photo'}
                        </span>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Discussions & closure updates */}
        <div className="lg:col-span-2 space-y-6">
          {/* Action box: Verify resolution if RESOLVED */}
          {complaint.status === 'resolved' && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card p-6 border border-emerald-200 bg-emerald-50/20 dark:border-emerald-900/30 dark:bg-emerald-950/5 shadow-sm space-y-4"
            >
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                <span>Verify Resolution Remarks</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Staff member left notes: <strong>"{complaint.resolutionNotes}"</strong>. Please confirm if you are satisfied to close the ticket.
              </p>

              <form onSubmit={handleCloseComplaint} className="space-y-4 pt-2">
                {/* Rating selection */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">
                    Rate Service Quality
                  </label>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-1 hover:scale-110 transition active:scale-95"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            star <= rating
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-300 dark:text-slate-700'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Rating comment */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">
                    Feedback / Review Notes
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Write a brief comment about resolution response..."
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    className="custom-input bg-white dark:bg-slate-900 border-slate-200"
                  />
                </div>

                <button
                  type="submit"
                  disabled={closingTicket}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-md transition interactive-btn flex items-center justify-center gap-1.5"
                >
                  {closingTicket ? 'Closing Ticket...' : 'Confirm Fix & Close Complaint'}
                </button>
              </form>
            </motion.div>
          )}

          {/* Chat / Discussion thread comments */}
          <div className="glass-card border border-slate-200/60 dark:border-slate-800 shadow-sm flex flex-col h-[400px]">
            <div className="flex items-center gap-2 px-5 py-4 border-b dark:border-slate-800">
              <MessageSquare className="w-4 h-4 text-brand-600 dark:text-brand-400" />
              <h3 className="font-bold text-xs text-slate-800 dark:text-white uppercase tracking-wider">
                Support Discussion Thread
              </h3>
            </div>

            {/* Bubbles stream */}
            <div className="flex-1 p-5 overflow-y-auto custom-scrollbar space-y-4">
              {complaint.comments.length === 0 ? (
                <div className="text-center py-16 text-slate-400 text-xs">
                  No replies posted yet. Send a message to start communicating withassigned staff.
                </div>
              ) : (
                complaint.comments.map((comm) => {
                  const isSelf = comm.sender?._id === user._id || comm.sender === user._id;
                  const senderName = comm.sender?.fullName || 'Portal User';
                  const senderRole = comm.sender?.role || 'staff';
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

            {/* Input form */}
            {complaint.status !== 'closed' && (
              <form onSubmit={handlePostComment} className="p-3 border-t dark:border-slate-800 flex gap-2">
                <input
                  type="text"
                  placeholder="Ask for updates or add remarks..."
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

export default ComplaintDetails;
