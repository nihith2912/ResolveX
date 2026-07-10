import express from 'express';
import {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
  getAllUsers,
  toggleUserStatus,
} from '../controllers/authController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes
router.post('/register', registerUser); // registerUser will check if staff creation needs admin auth
router.post('/login', loginUser);

// Protected profile routes
router.route('/profile')
  .get(protect, getUserProfile)
  .put(protect, updateUserProfile);

// Admin-only user management routes
router.route('/users')
  .get(protect, authorizeRoles('admin'), getAllUsers);

router.route('/users/:id/status')
  .put(protect, authorizeRoles('admin'), toggleUserStatus);

export default router;
