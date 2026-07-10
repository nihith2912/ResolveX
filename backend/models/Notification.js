import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  userReference: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  message: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ['submission', 'assignment', 'status_change', 'resolution', 'feedback', 'general'],
    default: 'general',
  },
  isRead: {
    type: Boolean,
    default: false,
  },
  complaintReference: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Complaint',
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
