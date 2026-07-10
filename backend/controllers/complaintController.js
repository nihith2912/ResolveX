import Complaint from '../models/Complaint.js';
import Department from '../models/Department.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import Feedback from '../models/Feedback.js';
import ActivityLog from '../models/ActivityLog.js';
import { analyzeComplaint, detectDuplicateComplaints } from '../utils/aiHelper.js';
import { sendNotificationEmail } from '../utils/email.js';

// Helper to broadcast socket events
const emitSocketNotification = (req, userId, event, data) => {
  const io = req.app.get('socketio');
  if (io) {
    io.to(userId.toString()).emit(event, data);
  }
};

/**
 * @desc    Submit a new complaint
 * @route   POST /api/complaints
 * @access  Private/Student
 */
export const submitComplaint = async (req, res) => {
  const { title, description, location, selectedCategory } = req.body;

  try {
    if (!title || !description || !location) {
      return res.status(400).json({ message: 'Title, description, and location are required fields.' });
    }

    // Process files uploaded (if any)
    let images = [];
    if (req.files && req.files.length > 0) {
      images = req.files.map(file => file.path || `/uploads/${file.filename}`);
    } else if (req.file) {
      images = [req.file.path || `/uploads/${req.file.filename}`];
    }

    // 1. Trigger AI Triage
    const aiResult = await analyzeComplaint(title, description);
    
    // Allow student override or default to AI classification
    const category = selectedCategory || aiResult.category;
    const priority = aiResult.priority;
    const summary = aiResult.summary;

    // 2. Scan for duplicate issues in the same location and category
    const duplicates = await detectDuplicateComplaints(location, category, title, description, Complaint);

    // 3. Generate Complaint Serial ID (RX-XXXX)
    const count = await Complaint.countDocuments();
    const complaintId = `RX-${1000 + count + 1}`;

    // 4. Resolve routing to the correct department based on category
    const matchingDept = await Department.findOne({ categories: category });

    const newComplaint = new Complaint({
      complaintId,
      title,
      description,
      category,
      location,
      priority,
      status: 'submitted',
      images,
      studentReference: req.user._id,
      assignedDepartment: matchingDept ? matchingDept._id : undefined,
    });

    // Add first timeline trace
    newComplaint.history.push({
      action: 'SUBMITTED',
      description: `Complaint submitted successfully. AI predicted category: '${category}', Priority: '${priority}'.`,
      updatedBy: req.user._id,
    });

    await newComplaint.save();

    // Create system notification for the student
    const notification = await Notification.create({
      userReference: req.user._id,
      message: `Your complaint ${complaintId} has been successfully submitted and is under review.`,
      type: 'submission',
      complaintReference: newComplaint._id,
    });

    emitSocketNotification(req, req.user._id, 'notification', notification);

    // Audit logs
    await ActivityLog.create({
      user: req.user._id,
      action: 'COMPLAINT_SUBMITTED',
      description: `Complaint ${complaintId} filed by ${req.user.fullName}.`,
    });

    // Send email alert
    await sendNotificationEmail(
      req.user.email,
      `Complaint Submitted - ${complaintId}`,
      `Hello ${req.user.fullName},`,
      `Your complaint titled "${title}" has been registered successfully with ID ${complaintId}. Our staff will review and resolve it shortly.`,
      `${process.env.FRONTEND_URL || 'http://localhost:5173'}/complaints/${newComplaint._id}`
    );

    // If an department matches, trigger email to department head or alert staff
    if (matchingDept && matchingDept.head) {
      // Find department head details if they are in the User model
      const deptHead = await User.findOne({ fullName: matchingDept.head, role: 'staff' });
      if (deptHead) {
        const staffNotify = await Notification.create({
          userReference: deptHead._id,
          message: `New ${category} complaint (${complaintId}) assigned to your department.`,
          type: 'assignment',
          complaintReference: newComplaint._id,
        });
        emitSocketNotification(req, deptHead._id, 'notification', staffNotify);
      }
    }

    return res.status(201).json({
      message: 'Complaint submitted successfully.',
      complaint: newComplaint,
      duplicates,
      aiSummary: summary,
      aiSuggestion: aiResult.recommendation
    });
  } catch (error) {
    console.error('Submission failure:', error);
    return res.status(500).json({ message: 'Server error during complaint submission.', error: error.message });
  }
};

/**
 * @desc    Get student complaints history
 * @route   GET /api/complaints/student
 * @access  Private/Student
 */
export const getStudentComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find({ studentReference: req.user._id })
      .populate('assignedDepartment', 'name head')
      .populate('assignedStaff', 'fullName email')
      .sort({ createdDate: -1 });
    return res.json(complaints);
  } catch (error) {
    return res.status(500).json({ message: 'Server error fetching complaints.', error: error.message });
  }
};

/**
 * @desc    Get complaints assigned to department staff member
 * @route   GET /api/complaints/staff
 * @access  Private/Staff
 */
export const getStaffComplaints = async (req, res) => {
  try {
    // Find the department the staff member belongs to
    const dept = await Department.findOne({ staffMembers: req.user._id });
    
    let query = {};
    if (dept) {
      // Staff can view complaints assigned to their department OR directly assigned to them
      query = {
        $or: [
          { assignedStaff: req.user._id },
          { assignedDepartment: dept._id }
        ]
      };
    } else {
      // Fallback: only view complaints explicitly assigned to them
      query = { assignedStaff: req.user._id };
    }

    const complaints = await Complaint.find(query)
      .populate('studentReference', 'fullName email phoneNumber studentId')
      .populate('assignedDepartment', 'name')
      .populate('assignedStaff', 'fullName')
      .sort({ createdDate: -1 });

    return res.json(complaints);
  } catch (error) {
    return res.status(500).json({ message: 'Server error fetching staff complaints.', error: error.message });
  }
};

/**
 * @desc    Get all complaints (Admin view)
 * @route   GET /api/complaints/admin
 * @access  Private/Admin
 */
export const getAdminComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find({})
      .populate('studentReference', 'fullName email studentId')
      .populate('assignedDepartment', 'name head')
      .populate('assignedStaff', 'fullName email')
      .sort({ createdDate: -1 });
    return res.json(complaints);
  } catch (error) {
    return res.status(500).json({ message: 'Server error listing complaints.', error: error.message });
  }
};

/**
 * @desc    Get single complaint detail
 * @route   GET /api/complaints/:id
 * @access  Private
 */
export const getComplaintDetails = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate('studentReference', 'fullName email phoneNumber studentId profileImage')
      .populate('assignedDepartment', 'name head')
      .populate('assignedStaff', 'fullName email profileImage')
      .populate('comments.sender', 'fullName role profileImage')
      .populate('history.updatedBy', 'fullName role');

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    // Role verification
    const isStudentOwner = req.user.role === 'student' && complaint.studentReference._id.toString() === req.user._id.toString();
    const isStaffMember = req.user.role === 'staff';
    const isAdmin = req.user.role === 'admin';

    if (!isStudentOwner && !isStaffMember && !isAdmin) {
      return res.status(403).json({ message: 'Access forbidden: You do not have authorization to view this complaint.' });
    }

    return res.json(complaint);
  } catch (error) {
    return res.status(500).json({ message: 'Server error fetching complaint details.', error: error.message });
  }
};

/**
 * @desc    Assign complaint (Admin only)
 * @route   PUT /api/complaints/:id/assign
 * @access  Private/Admin
 */
export const assignComplaint = async (req, res) => {
  const { departmentId, staffId, priority } = req.body;

  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    const dept = await Department.findById(departmentId);
    if (!dept) {
      return res.status(400).json({ message: 'Invalid assigned department.' });
    }

    let staff = null;
    if (staffId) {
      staff = await User.findById(staffId);
      if (!staff || staff.role !== 'staff') {
        return res.status(400).json({ message: 'Invalid assigned staff member.' });
      }
    }

    complaint.assignedDepartment = dept._id;
    if (staff) {
      complaint.assignedStaff = staff._id;
      complaint.status = 'assigned';
    } else {
      complaint.status = 'pending_review';
    }

    if (priority) {
      complaint.priority = priority;
    }

    const historyDescription = staff
      ? `Assigned to department '${dept.name}' and staff '${staff.fullName}'.`
      : `Re-routed to department '${dept.name}'.`;

    complaint.history.push({
      action: 'ASSIGNED',
      description: historyDescription,
      updatedBy: req.user._id,
    });

    await complaint.save();

    // Trigger Notification for student
    const studentNotify = await Notification.create({
      userReference: complaint.studentReference,
      message: `Your complaint ${complaint.complaintId} has been assigned to the ${dept.name} department.`,
      type: 'status_change',
      complaintReference: complaint._id,
    });
    emitSocketNotification(req, complaint.studentReference, 'notification', studentNotify);

    // Trigger Notification for staff (if assigned)
    if (staff) {
      const staffNotify = await Notification.create({
        userReference: staff._id,
        message: `New complaint ${complaint.complaintId} has been assigned to you.`,
        type: 'assignment',
        complaintReference: complaint._id,
      });
      emitSocketNotification(req, staff._id, 'notification', staffNotify);

      // Email assigned staff
      await sendNotificationEmail(
        staff.email,
        `New Complaint Assignment - ${complaint.complaintId}`,
        `Hello ${staff.fullName},`,
        `You have been assigned a new complaint titled "${complaint.title}" (ID: ${complaint.complaintId}) for resolving. Please check your staff dashboard.`,
        `${process.env.FRONTEND_URL || 'http://localhost:5173'}/staff/complaints/${complaint._id}`
      );
    }

    // Email student
    const studentUser = await User.findById(complaint.studentReference);
    if (studentUser) {
      await sendNotificationEmail(
        studentUser.email,
        `Complaint Update - Assigned - ${complaint.complaintId}`,
        `Hello ${studentUser.fullName},`,
        `Your complaint (ID: ${complaint.complaintId}) has been assigned to the ${dept.name} department for resolution.`,
        `${process.env.FRONTEND_URL || 'http://localhost:5173'}/complaints/${complaint._id}`
      );
    }

    return res.json({ message: 'Complaint successfully assigned.', complaint });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error assigning complaint.', error: error.message });
  }
};

/**
 * @desc    Update complaint status/progress (Staff/Admin only)
 * @route   PUT /api/complaints/:id/status
 * @access  Private/Staff/Admin
 */
export const updateComplaintStatus = async (req, res) => {
  const { status, remarks } = req.body;

  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    // Verify authorized user
    const isAdmin = req.user.role === 'admin';
    const isDeptStaff = req.user.role === 'staff'; // Staff can update if assigned or within department

    if (!isAdmin && !isDeptStaff) {
      return res.status(403).json({ message: 'Access forbidden: Only Staff or Admins can update complaint status.' });
    }

    if (req.user.role === 'staff' && !complaint.assignedStaff) {
      // Auto claim complaint for this staff member if they are updating it
      complaint.assignedStaff = req.user._id;
    }

    complaint.status = status;
    
    let resolutionNotesText = '';
    let resolutionImages = [];

    if (status === 'resolved') {
      if (!remarks) {
        return res.status(400).json({ message: 'Remarks or resolution notes are required to resolve a complaint.' });
      }
      complaint.resolutionNotes = remarks;
      
      // Check for uploaded proof files
      if (req.files && req.files.length > 0) {
        resolutionImages = req.files.map(file => file.path || `/uploads/${file.filename}`);
      } else if (req.file) {
        resolutionImages = [req.file.path || `/uploads/${req.file.filename}`];
      }
      complaint.resolutionImages = resolutionImages;
    }

    const historyDescription = status === 'resolved'
      ? `Complaint marked as RESOLVED by staff. Remarks: ${remarks}`
      : `Complaint progress updated to '${status}'. Remarks: ${remarks || 'None'}`;

    complaint.history.push({
      action: status.toUpperCase(),
      description: historyDescription,
      updatedBy: req.user._id,
    });

    await complaint.save();

    // Notify Student
    const studentNotify = await Notification.create({
      userReference: complaint.studentReference,
      message: `Your complaint ${complaint.complaintId} has been updated to status: ${status}.`,
      type: status === 'resolved' ? 'resolution' : 'status_change',
      complaintReference: complaint._id,
    });
    emitSocketNotification(req, complaint.studentReference, 'notification', studentNotify);

    // Email student
    const studentUser = await User.findById(complaint.studentReference);
    if (studentUser) {
      await sendNotificationEmail(
        studentUser.email,
        `Complaint Status Update - ${status.toUpperCase()} - ${complaint.complaintId}`,
        `Hello ${studentUser.fullName},`,
        `The status of your complaint (ID: ${complaint.complaintId}) has been updated to "${status}".${
          status === 'resolved' ? `\nResolution details: "${remarks}"` : ''
        }`,
        `${process.env.FRONTEND_URL || 'http://localhost:5173'}/complaints/${complaint._id}`
      );
    }

    return res.json({ message: `Complaint status successfully updated to '${status}'.`, complaint });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error updating status.', error: error.message });
  }
};

/**
 * @desc    Verify resolution and close complaint (Student only)
 * @route   PUT /api/complaints/:id/close
 * @access  Private/Student
 */
export const verifyComplaintResolution = async (req, res) => {
  const { rating, feedback } = req.body;

  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    if (complaint.studentReference.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access forbidden: Only the student who submitted the complaint can verify and close it.' });
    }

    if (complaint.status !== 'resolved') {
      return res.status(400).json({ message: 'Complaints can only be verified and closed if they are in the "resolved" state.' });
    }

    if (!rating) {
      return res.status(400).json({ message: 'Feedback rating is required to close the complaint.' });
    }

    complaint.status = 'closed';
    complaint.history.push({
      action: 'CLOSED',
      description: `Student verified resolution and closed the complaint. Rating: ${rating} stars.`,
      updatedBy: req.user._id,
    });

    await complaint.save();

    // Create Feedback entry
    const newFeedback = await Feedback.create({
      complaintReference: complaint._id,
      studentFeedback: feedback || '',
      rating,
    });

    // Notify Staff member if one was assigned
    if (complaint.assignedStaff) {
      const staffNotify = await Notification.create({
        userReference: complaint.assignedStaff,
        message: `Complaint ${complaint.complaintId} has been closed by the student with rating: ${rating} stars.`,
        type: 'feedback',
        complaintReference: complaint._id,
      });
      emitSocketNotification(req, complaint.assignedStaff, 'notification', staffNotify);
    }

    await ActivityLog.create({
      user: req.user._id,
      action: 'COMPLAINT_CLOSED',
      description: `Complaint ${complaint.complaintId} closed with feedback. Rating: ${rating}/5.`,
    });

    return res.json({ message: 'Complaint successfully verified and closed.', complaint, feedback: newFeedback });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error closing complaint.', error: error.message });
  }
};

/**
 * @desc    Add a message/comment to complaint discussion thread
 * @route   POST /api/complaints/:id/comments
 * @access  Private
 */
export const addComment = async (req, res) => {
  const { message } = req.body;

  try {
    if (!message) {
      return res.status(400).json({ message: 'Message text is required.' });
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    // Role authorization check
    const isStudentOwner = req.user.role === 'student' && complaint.studentReference.toString() === req.user._id.toString();
    const isStaff = req.user.role === 'staff';
    const isAdmin = req.user.role === 'admin';

    if (!isStudentOwner && !isStaff && !isAdmin) {
      return res.status(403).json({ message: 'Access forbidden: You cannot participate in this discussion.' });
    }

    // Check for comment file attachment
    let attachment = '';
    if (req.file) {
      attachment = req.file.path || `/uploads/${req.file.filename}`;
    }

    const comment = {
      sender: req.user._id,
      message,
      attachment,
    };

    complaint.comments.push(comment);
    await complaint.save();

    // Live sync comments via socket
    const io = req.app.get('socketio');
    if (io) {
      // Populate sender detail to send back to clients
      const populatedComplaint = await Complaint.findById(req.params.id)
        .populate('comments.sender', 'fullName role profileImage');
      const latestComment = populatedComplaint.comments[populatedComplaint.comments.length - 1];

      // Emit comment update to complaint room
      io.to(complaint._id.toString()).emit('new_comment', latestComment);
    }

    // Send notifications to counterpart
    let recipientId = null;
    if (req.user.role === 'student') {
      recipientId = complaint.assignedStaff || null;
    } else {
      recipientId = complaint.studentReference;
    }

    if (recipientId) {
      const commentNotify = await Notification.create({
        userReference: recipientId,
        message: `New message on complaint ${complaint.complaintId} from ${req.user.fullName}.`,
        type: 'general',
        complaintReference: complaint._id,
      });
      emitSocketNotification(req, recipientId, 'notification', commentNotify);
    }

    // Return the inserted comment populated
    const commentWithSender = {
      ...comment,
      sender: {
        _id: req.user._id,
        fullName: req.user.fullName,
        role: req.user.role,
        profileImage: req.user.profileImage
      },
      timestamp: new Date()
    };

    return res.status(201).json(commentWithSender);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error posting comment.', error: error.message });
  }
};
