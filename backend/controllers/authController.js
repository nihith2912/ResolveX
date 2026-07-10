import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import ActivityLog from '../models/ActivityLog.js';

// Helper to generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'resolve_x_secret_key_2026', {
    expiresIn: '30d',
  });
};

/**
 * @desc    Register a new user (student or staff/admin by admins)
 * @route   POST /api/auth/register
 * @access  Public (for students) / Protected Admin (for staff creation)
 */
export const registerUser = async (req, res) => {
  const { fullName, email, phoneNumber, studentId, department, role, password } = req.body;

  try {
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists with this email address.' });
    }

    // Role-based validations
    if (role === 'staff' || role === 'admin') {
      // Check if registration is initiated by an admin
      const creatorIsAdmin = req.user && req.user.role === 'admin';
      if (!creatorIsAdmin) {
        return res.status(403).json({ message: 'Access forbidden: Only Administrators can create staff or admin accounts.' });
      }
    }

    const user = await User.create({
      fullName,
      email,
      phoneNumber,
      studentId: role === 'student' ? studentId : undefined,
      department: role !== 'student' ? department : undefined,
      role: role || 'student',
      password,
    });

    if (user) {
      // Log activity
      await ActivityLog.create({
        user: user._id,
        action: 'USER_REGISTERED',
        description: `New user ${user.fullName} (${user.role}) registered.`,
      });

      return res.status(201).json({
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        studentId: user.studentId,
        department: user.department,
        phoneNumber: user.phoneNumber,
        profileImage: user.profileImage,
        token: generateToken(user._id),
      });
    } else {
      return res.status(400).json({ message: 'Invalid user data provided.' });
    }
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({ message: 'Server error during registration.', error: error.message });
  }
};

/**
 * @desc    Authenticate user & get token
 * @route   POST /api/auth/login
 * @access  Public
 */
export const loginUser = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      if (!user.isActive) {
        return res.status(403).json({ message: 'Your account has been deactivated. Please contact administration.' });
      }

      // Log Login Activity
      await ActivityLog.create({
        user: user._id,
        action: 'USER_LOGIN',
        description: `User ${user.fullName} logged in successfully.`,
      });

      return res.json({
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        studentId: user.studentId,
        department: user.department,
        phoneNumber: user.phoneNumber,
        profileImage: user.profileImage,
        token: generateToken(user._id),
      });
    } else {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Server error during login.', error: error.message });
  }
};

/**
 * @desc    Get user profile
 * @route   GET /api/auth/profile
 * @access  Private
 */
export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      return res.json({
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        studentId: user.studentId,
        department: user.department,
        phoneNumber: user.phoneNumber,
        profileImage: user.profileImage,
        isActive: user.isActive,
      });
    } else {
      return res.status(404).json({ message: 'User not found.' });
    }
  } catch (error) {
    return res.status(500).json({ message: 'Server error fetching profile.', error: error.message });
  }
};

/**
 * @desc    Update user profile
 * @route   PUT /api/auth/profile
 * @access  Private
 */
export const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      user.fullName = req.body.fullName || user.fullName;
      user.phoneNumber = req.body.phoneNumber !== undefined ? req.body.phoneNumber : user.phoneNumber;
      
      // Update profile picture URL
      if (req.body.profileImage !== undefined) {
        user.profileImage = req.body.profileImage;
      }

      if (req.body.password) {
        user.password = req.body.password;
      }

      const updatedUser = await user.save();

      await ActivityLog.create({
        user: user._id,
        action: 'PROFILE_UPDATED',
        description: `User ${user.fullName} updated profile details.`,
      });

      return res.json({
        _id: updatedUser._id,
        fullName: updatedUser.fullName,
        email: updatedUser.email,
        role: updatedUser.role,
        studentId: updatedUser.studentId,
        department: updatedUser.department,
        phoneNumber: updatedUser.phoneNumber,
        profileImage: updatedUser.profileImage,
        token: generateToken(updatedUser._id),
      });
    } else {
      return res.status(404).json({ message: 'User not found.' });
    }
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({ message: 'Server error updating profile.', error: error.message });
  }
};

/**
 * @desc    Get all users (Admin view)
 * @route   GET /api/auth/users
 * @access  Private/Admin
 */
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('-password').sort({ createdDate: -1 });
    return res.json(users);
  } catch (error) {
    return res.status(500).json({ message: 'Server error listing users.', error: error.message });
  }
};

/**
 * @desc    Toggle user status (Active/Inactive)
 * @route   PUT /api/auth/users/:id/status
 * @access  Private/Admin
 */
export const toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (user.role === 'admin' && user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot deactivate your own Administrator account.' });
    }

    user.isActive = !user.isActive;
    await user.save();

    await ActivityLog.create({
      user: req.user._id,
      action: 'USER_STATUS_TOGGLED',
      description: `Admin ${req.user.fullName} changed user status of ${user.fullName} to ${user.isActive ? 'Active' : 'Inactive'}.`,
    });

    return res.json({ message: `Successfully updated user status. User is now ${user.isActive ? 'Active' : 'Inactive'}.`, user });
  } catch (error) {
    return res.status(500).json({ message: 'Server error changing status.', error: error.message });
  }
};
