import Complaint from '../models/Complaint.js';
import User from '../models/User.js';
import Department from '../models/Department.js';
import Feedback from '../models/Feedback.js';
import ActivityLog from '../models/ActivityLog.js';
import PDFDocument from 'pdfkit';

/**
 * @desc    Get dashboard metrics summary based on roles
 * @route   GET /api/analytics/dashboard
 * @access  Private
 */
export const getDashboardStats = async (req, res) => {
  try {
    const role = req.user.role;
    
    // Admin Stats
    if (role === 'admin') {
      const totalUsers = await User.countDocuments();
      const totalStudents = await User.countDocuments({ role: 'student' });
      const totalStaff = await User.countDocuments({ role: 'staff' });
      
      const totalComplaints = await Complaint.countDocuments();
      const pendingReview = await Complaint.countDocuments({ status: 'submitted' });
      const assigned = await Complaint.countDocuments({ status: 'assigned' });
      const inProgress = await Complaint.countDocuments({ status: 'in_progress' });
      const resolved = await Complaint.countDocuments({ status: 'resolved' });
      const closed = await Complaint.countDocuments({ status: 'closed' });

      // Calculate Average Resolution Time (simple mock or computed from history)
      const resolvedComplaints = await Complaint.find({ status: { $in: ['resolved', 'closed'] } });
      let avgResolutionDays = 0;
      if (resolvedComplaints.length > 0) {
        let totalMs = 0;
        resolvedComplaints.forEach((comp) => {
          const start = new Date(comp.createdDate);
          // Find resolution timestamp in history
          const resHistory = comp.history.find(h => h.action === 'RESOLVED');
          const end = resHistory ? new Date(resHistory.timestamp) : new Date(comp.updatedDate);
          totalMs += (end - start);
        });
        avgResolutionDays = (totalMs / resolvedComplaints.length) / (1000 * 60 * 60 * 24);
      }

      // Calculate Student Satisfaction rating
      const feed = await Feedback.find({});
      const avgRating = feed.length > 0 ? (feed.reduce((sum, f) => sum + f.rating, 0) / feed.length).toFixed(1) : '5.0';

      return res.json({
        usersCount: { total: totalUsers, students: totalStudents, staff: totalStaff },
        complaintsCount: {
          total: totalComplaints,
          pending: pendingReview,
          assigned,
          inProgress,
          resolved,
          closed,
          open: pendingReview + assigned + inProgress,
        },
        performance: {
          avgResolutionTimeDays: avgResolutionDays.toFixed(1),
          satisfactionScore: avgRating,
        },
      });
    }

    // Staff Dashboard metrics
    if (role === 'staff') {
      const dept = await Department.findOne({ staffMembers: req.user._id });
      let query = {};
      if (dept) {
        query = {
          $or: [
            { assignedStaff: req.user._id },
            { assignedDepartment: dept._id }
          ]
        };
      } else {
        query = { assignedStaff: req.user._id };
      }

      const total = await Complaint.countDocuments(query);
      const pending = await Complaint.countDocuments({ ...query, status: { $in: ['submitted', 'assigned'] } });
      const inProgress = await Complaint.countDocuments({ ...query, status: 'in_progress' });
      const resolved = await Complaint.countDocuments({ ...query, status: 'resolved' });
      const closed = await Complaint.countDocuments({ ...query, status: 'closed' });

      // Workload Performance Ratio
      const completedCount = resolved + closed;
      const completionRate = total > 0 ? Math.round((completedCount / total) * 100) : 0;

      return res.json({
        total,
        pending,
        inProgress,
        resolved,
        closed,
        completionRate,
      });
    }

    // Student Dashboard metrics
    if (role === 'student') {
      const query = { studentReference: req.user._id };
      const total = await Complaint.countDocuments(query);
      const pending = await Complaint.countDocuments({ ...query, status: { $in: ['submitted', 'assigned'] } });
      const inProgress = await Complaint.countDocuments({ ...query, status: 'in_progress' });
      const resolved = await Complaint.countDocuments({ ...query, status: 'resolved' });
      const closed = await Complaint.countDocuments({ ...query, status: 'closed' });

      return res.json({
        total,
        pending,
        inProgress,
        resolved,
        closed,
      });
    }
  } catch (error) {
    return res.status(500).json({ message: 'Error calculating dashboard stats.', error: error.message });
  }
};

/**
 * @desc    Get counts grouped by category
 * @route   GET /api/analytics/categories
 * @access  Private
 */
export const getCategoryStats = async (req, res) => {
  try {
    const stats = await Complaint.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $project: { category: '$_id', count: 1, _id: 0 } },
      { $sort: { count: -1 } }
    ]);
    return res.json(stats);
  } catch (error) {
    return res.status(500).json({ message: 'Error fetching category statistics.', error: error.message });
  }
};

/**
 * @desc    Get statistics for departments workload and resolution
 * @route   GET /api/analytics/departments
 * @access  Private/Admin
 */
export const getDepartmentStats = async (req, res) => {
  try {
    const departments = await Department.find({});
    const stats = [];

    for (const dept of departments) {
      const total = await Complaint.countDocuments({ assignedDepartment: dept._id });
      const pending = await Complaint.countDocuments({ assignedDepartment: dept._id, status: { $in: ['submitted', 'assigned'] } });
      const inProgress = await Complaint.countDocuments({ assignedDepartment: dept._id, status: 'in_progress' });
      const resolved = await Complaint.countDocuments({ assignedDepartment: dept._id, status: { $in: ['resolved', 'closed'] } });

      stats.push({
        name: dept.name,
        head: dept.head,
        totalComplaints: total,
        pendingComplaints: pending,
        inProgressComplaints: inProgress,
        resolvedComplaints: resolved,
        resolutionRate: total > 0 ? Math.round((resolved / total) * 100) : 100,
      });
    }

    return res.json(stats);
  } catch (error) {
    return res.status(500).json({ message: 'Error calculating department workload.', error: error.message });
  }
};

/**
 * @desc    Get monthly complaint submissions trends
 * @route   GET /api/analytics/trends
 * @access  Private/Admin
 */
export const getMonthlyTrends = async (req, res) => {
  try {
    const currentYear = new Date().getFullYear();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    const trends = await Complaint.aggregate([
      {
        $match: {
          createdDate: {
            $gte: new Date(`${currentYear}-01-01`),
            $lte: new Date(`${currentYear}-12-31`)
          }
        }
      },
      {
        $group: {
          _id: { $month: '$createdDate' },
          count: { $sum: 1 },
          resolved: {
            $sum: {
              $cond: [{ $in: ['$status', ['resolved', 'closed']] }, 1, 0]
            }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Map database results to all 12 months array
    const chartData = months.map((month, index) => {
      const match = trends.find((t) => t._id === index + 1);
      return {
        month,
        submitted: match ? match.count : 0,
        resolved: match ? match.resolved : 0,
      };
    });

    return res.json(chartData);
  } catch (error) {
    return res.status(500).json({ message: 'Error fetching trends data.', error: error.message });
  }
};

/**
 * @desc    Get activity logs audit
 * @route   GET /api/analytics/activity
 * @access  Private/Admin
 */
export const getActivityLogs = async (req, res) => {
  try {
    const logs = await ActivityLog.find({})
      .populate('user', 'fullName email role')
      .sort({ timestamp: -1 })
      .limit(100);
    return res.json(logs);
  } catch (error) {
    return res.status(500).json({ message: 'Error retrieving audit logs.', error: error.message });
  }
};

/**
 * @desc    Export complaints data (CSV or PDF)
 * @route   GET /api/analytics/export
 * @access  Private/Admin
 */
export const exportComplaintsData = async (req, res) => {
  const { format, status, category, priority } = req.query;

  try {
    const filter = {};
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (priority) filter.priority = priority;

    const complaints = await Complaint.find(filter)
      .populate('studentReference', 'fullName studentId')
      .populate('assignedDepartment', 'name')
      .populate('assignedStaff', 'fullName')
      .sort({ createdDate: -1 });

    // Format: CSV
    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="ResolveX_Complaints_Report.csv"');
      
      let csv = 'Complaint ID,Title,Category,Priority,Status,Location,Student Name,Student ID,Department,Assigned Staff,Created Date\n';
      
      complaints.forEach((c) => {
        const studentName = c.studentReference?.fullName?.replace(/"/g, '""') || 'N/A';
        const studentId = c.studentReference?.studentId || 'N/A';
        const deptName = c.assignedDepartment?.name || 'Unassigned';
        const staffName = c.assignedStaff?.fullName || 'Unassigned';
        const titleClean = c.title.replace(/"/g, '""');
        const createdStr = new Date(c.createdDate).toLocaleDateString();

        csv += `"${c.complaintId}","${titleClean}","${c.category}","${c.priority}","${c.status}","${c.location}","${studentName}","${studentId}","${deptName}","${staffName}","${createdStr}"\n`;
      });

      return res.send(csv);
    }

    // Format: PDF
    if (format === 'pdf') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="ResolveX_Complaints_Report.pdf"');

      const doc = new PDFDocument({ margin: 30 });
      doc.pipe(res);

      // Header Banner
      doc.rect(0, 0, 612, 100).fill('#4f46e5');
      doc.fillColor('#ffffff').fontSize(24).font('Helvetica-Bold').text('ResolveX Portal', 30, 25);
      doc.fontSize(12).font('Helvetica').text('Smart Campus Complaint Analytics & Audit Summary', 30, 55);
      
      doc.fillColor('#1e293b').fontSize(14).font('Helvetica-Bold').text('Report Details', 30, 120);
      doc.fontSize(10).font('Helvetica').text(`Generated Date: ${new Date().toLocaleString()}`, 30, 140);
      doc.text(`Total Records Found: ${complaints.length}`, 30, 155);
      doc.text(`Filters Applied: Status=${status || 'All'}, Category=${category || 'All'}, Priority=${priority || 'All'}`, 30, 170);
      
      doc.moveDown(2);
      doc.strokeColor('#cbd5e1').moveTo(30, 190).lineTo(582, 190).stroke();

      // Complaints list rendering
      let y = 205;
      complaints.forEach((comp, idx) => {
        // Add page if exceeding limit
        if (y > 700) {
          doc.addPage();
          y = 40;
        }

        doc.fontSize(11).font('Helvetica-Bold').fillColor('#4f46e5').text(`${comp.complaintId}: ${comp.title}`, 30, y);
        y += 15;
        
        doc.fontSize(9).font('Helvetica').fillColor('#475569');
        doc.text(`Category: ${comp.category} | Priority: ${comp.priority} | Status: ${comp.status.toUpperCase()}`, 30, y);
        y += 12;

        const student = comp.studentReference ? `${comp.studentReference.fullName} (${comp.studentReference.studentId || 'No ID'})` : 'Anonymous';
        const staff = comp.assignedStaff ? comp.assignedStaff.fullName : 'None';
        const dept = comp.assignedDepartment ? comp.assignedDepartment.name : 'None';
        
        doc.text(`Location: ${comp.location} | Student: ${student} | Assigned: Dept: ${dept}, Staff: ${staff}`, 30, y);
        y += 20;

        doc.strokeColor('#f1f5f9').moveTo(30, y).lineTo(582, y).stroke();
        y += 10;
      });

      doc.end();
      return;
    }

    return res.status(400).json({ message: 'Invalid export format. Choose "csv" or "pdf".' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error exporting analytics reports.', error: error.message });
  }
};
