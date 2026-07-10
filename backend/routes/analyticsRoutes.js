import express from 'express';
import {
  getDashboardStats,
  getCategoryStats,
  getDepartmentStats,
  getMonthlyTrends,
  getActivityLogs,
  exportComplaintsData,
} from '../controllers/analyticsController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/dashboard', protect, getDashboardStats);
router.get('/categories', protect, getCategoryStats);

// Admin-only metrics routes
router.get('/departments', protect, authorizeRoles('admin'), getDepartmentStats);
router.get('/trends', protect, authorizeRoles('admin'), getMonthlyTrends);
router.get('/activity', protect, authorizeRoles('admin'), getActivityLogs);
router.get('/export', protect, authorizeRoles('admin'), exportComplaintsData);

export default router;
