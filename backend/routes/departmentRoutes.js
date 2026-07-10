import express from 'express';
import {
  createDepartment,
  getDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
} from '../controllers/departmentController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .post(protect, authorizeRoles('admin'), createDepartment)
  .get(protect, getDepartments);

router.route('/:id')
  .get(protect, getDepartmentById)
  .put(protect, authorizeRoles('admin'), updateDepartment)
  .delete(protect, authorizeRoles('admin'), deleteDepartment);

export default router;
