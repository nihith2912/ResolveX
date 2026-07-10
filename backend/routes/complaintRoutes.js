import express from 'express';
import {
  submitComplaint,
  getStudentComplaints,
  getStaffComplaints,
  getAdminComplaints,
  getComplaintDetails,
  assignComplaint,
  updateComplaintStatus,
  verifyComplaintResolution,
  addComment,
} from '../controllers/complaintController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';
import { upload } from '../config/cloudinary.js';

const router = express.Router();

// Student complaint filing with files upload middleware (max 5 files)
router.route('/')
  .post(protect, upload.array('images', 5), submitComplaint);

// Roles queries endpoints
router.get('/student', protect, getStudentComplaints);
router.get('/staff', protect, getStaffComplaints);
router.get('/admin', protect, authorizeRoles('admin'), getAdminComplaints);

// Specific complaint query
router.route('/:id')
  .get(protect, getComplaintDetails);

// Actions routes
router.put('/:id/assign', protect, authorizeRoles('admin'), assignComplaint);

// Staff updates status and uploads resolution proof images
router.put('/:id/status', protect, upload.array('resolutionImages', 5), updateComplaintStatus);

// Student confirms closure with rating and feedback reviews
router.put('/:id/close', protect, verifyComplaintResolution);

// Thread discussion comments
router.route('/:id/comments')
  .post(protect, upload.single('attachment'), addComment);

export default router;
