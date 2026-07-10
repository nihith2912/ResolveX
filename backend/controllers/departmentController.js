import Department from '../models/Department.js';
import User from '../models/User.js';
import ActivityLog from '../models/ActivityLog.js';

/**
 * @desc    Create a new department (Admin only)
 * @route   POST /api/departments
 * @access  Private/Admin
 */
export const createDepartment = async (req, res) => {
  const { name, head, categories } = req.body;

  try {
    const deptExists = await Department.findOne({ name: { $regex: new RegExp(`^${name.trim()}$`, 'i') } });
    if (deptExists) {
      return res.status(400).json({ message: 'Department with this name already exists.' });
    }

    const department = await Department.create({
      name: name.trim(),
      head: head || '',
      categories: categories || [],
    });

    await ActivityLog.create({
      user: req.user._id,
      action: 'DEPARTMENT_CREATED',
      description: `Department '${department.name}' created by admin.`,
    });

    return res.status(201).json(department);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error creating department.', error: error.message });
  }
};

/**
 * @desc    Get all departments
 * @route   GET /api/departments
 * @access  Private
 */
export const getDepartments = async (req, res) => {
  try {
    const departments = await Department.find({}).populate('staffMembers', 'fullName email role isActive');
    return res.json(departments);
  } catch (error) {
    return res.status(500).json({ message: 'Server error listing departments.', error: error.message });
  }
};

/**
 * @desc    Get single department details
 * @route   GET /api/departments/:id
 * @access  Private
 */
export const getDepartmentById = async (req, res) => {
  try {
    const department = await Department.findById(req.params.id).populate('staffMembers', 'fullName email role isActive');
    if (!department) {
      return res.status(404).json({ message: 'Department not found.' });
    }
    return res.json(department);
  } catch (error) {
    return res.status(500).json({ message: 'Server error retrieving department details.', error: error.message });
  }
};

/**
 * @desc    Update department details (Admin only)
 * @route   PUT /api/departments/:id
 * @access  Private/Admin
 */
export const updateDepartment = async (req, res) => {
  const { name, head, categories, staffMembers } = req.body;

  try {
    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({ message: 'Department not found.' });
    }

    department.name = name !== undefined ? name.trim() : department.name;
    department.head = head !== undefined ? head.trim() : department.head;
    department.categories = categories !== undefined ? categories : department.categories;
    department.staffMembers = staffMembers !== undefined ? staffMembers : department.staffMembers;

    const updatedDept = await department.save();

    // Side effect: update User models' department field for newly assigned staff
    if (staffMembers) {
      // Clear department for users who were removed
      await User.updateMany(
        { department: department.name, role: 'staff', _id: { $nin: staffMembers } },
        { $unset: { department: '' } }
      );
      // Set department for current staff
      await User.updateMany(
        { _id: { $in: staffMembers } },
        { $set: { department: updatedDept.name } }
      );
    }

    await ActivityLog.create({
      user: req.user._id,
      action: 'DEPARTMENT_UPDATED',
      description: `Department '${updatedDept.name}' updated by admin.`,
    });

    return res.json(updatedDept);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error updating department.', error: error.message });
  }
};

/**
 * @desc    Delete department (Admin only)
 * @route   DELETE /api/departments/:id
 * @access  Private/Admin
 */
export const deleteDepartment = async (req, res) => {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({ message: 'Department not found.' });
    }

    // Reset user models' department values before deleting
    await User.updateMany(
      { department: department.name },
      { $unset: { department: '' } }
    );

    await Department.findByIdAndDelete(req.params.id);

    await ActivityLog.create({
      user: req.user._id,
      action: 'DEPARTMENT_DELETED',
      description: `Department '${department.name}' deleted by admin.`,
    });

    return res.json({ message: 'Department deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ message: 'Server error deleting department.', error: error.message });
  }
};
