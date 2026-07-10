import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import User from './models/User.js';
import Department from './models/Department.js';
import Complaint from './models/Complaint.js';
import Feedback from './models/Feedback.js';
import ActivityLog from './models/ActivityLog.js';

dotenv.config();

const seedData = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/resolve_x';
    await mongoose.connect(mongoURI);
    console.log('Connected to MongoDB database for seeding...');

    // Clear existing data
    await User.deleteMany({});
    await Department.deleteMany({});
    await Complaint.deleteMany({});
    await Feedback.deleteMany({});
    await ActivityLog.deleteMany({});
    console.log('Cleared existing collections data.');

    // 1. Create Admins
    const adminUser = await User.create({
      fullName: 'Chief Admin Administrator',
      email: 'admin@resolvex.edu',
      phoneNumber: '+919988776655',
      role: 'admin',
      password: 'AdminPass123',
    });
    console.log('Admin account created successfully.');

    // 2. Create Staff Members
    const itStaff = await User.create({
      fullName: 'Rohan Verma (IT Specialist)',
      email: 'it_staff@resolvex.edu',
      phoneNumber: '+919988770011',
      role: 'staff',
      password: 'StaffPass123',
    });

    const facilityStaff = await User.create({
      fullName: 'Kamlesh Kumar (Facilities Supervisor)',
      email: 'hostel_staff@resolvex.edu',
      phoneNumber: '+919988770022',
      role: 'staff',
      password: 'StaffPass123',
    });

    const academicStaff = await User.create({
      fullName: 'Dr. Shruti Sen (Lab Coordinator)',
      email: 'academic_staff@resolvex.edu',
      phoneNumber: '+919988770033',
      role: 'staff',
      password: 'StaffPass123',
    });
    console.log('Staff accounts created successfully.');

    // 3. Create Students
    const student1 = await User.create({
      fullName: 'Aarav Mehta',
      email: 'aarav@resolvex.edu',
      phoneNumber: '+919988001122',
      studentId: 'STU/2026/0045',
      role: 'student',
      password: 'StudentPass123',
    });

    const student2 = await User.create({
      fullName: 'Diya Sharma',
      email: 'diya@resolvex.edu',
      phoneNumber: '+919988001133',
      studentId: 'STU/2026/0122',
      role: 'student',
      password: 'StudentPass123',
    });
    console.log('Student accounts created successfully.');

    // 4. Create Departments
    const itDept = await Department.create({
      name: 'IT Department',
      head: 'Dr. Ravi Shanker',
      staffMembers: [itStaff._id],
      categories: ['WiFi & Internet', 'Other'],
    });

    const facilityDept = await Department.create({
      name: 'Hostel & Facilities',
      head: 'Prof. Anjali Sharma',
      staffMembers: [facilityStaff._id],
      categories: ['Hostel', 'Water Supply', 'Electricity', 'Security', 'Sanitation', 'Parking', 'Other'],
    });

    const academicDept = await Department.create({
      name: 'Academic Facilities',
      head: 'Dr. Mukund Rao',
      staffMembers: [academicStaff._id],
      categories: ['Classroom', 'Library', 'Laboratory', 'Sports Facilities'],
    });

    const cafeteriaDept = await Department.create({
      name: 'Cafeteria Services',
      head: 'Chef Suresh Kumar',
      staffMembers: [facilityStaff._id], // facility staff also covers cafeteria
      categories: ['Cafeteria'],
    });
    console.log('Departments created successfully.');

    // Link staff to departments in User objects
    itStaff.department = itDept.name;
    await itStaff.save();
    facilityStaff.department = facilityDept.name;
    await facilityStaff.save();
    academicStaff.department = academicDept.name;
    await academicStaff.save();

    // 5. Create Sample Complaints across varying months (for analytical trends)
    console.log('Creating historical complaints for analytics data...');
    const now = new Date();
    
    // Helper to generate dates in previous months
    const getPastDate = (daysAgo) => {
      const d = new Date();
      d.setDate(d.getDate() - daysAgo);
      return d;
    };

    // Resolved Complaint (WiFi outage in hostel)
    const c1 = await Complaint.create({
      complaintId: 'RX-1001',
      title: 'WiFi Connection Failure in Block C Hostel',
      description: 'The router on the 3rd floor of Block C hostel has been blinking red, and no student is able to connect to the internet since morning. This is disrupting semester project prep.',
      category: 'WiFi & Internet',
      location: 'Block C Hostel, 3rd Floor',
      priority: 'high',
      status: 'resolved',
      studentReference: student1._id,
      assignedDepartment: itDept._id,
      assignedStaff: itStaff._id,
      resolutionNotes: 'Replaced the main fiber optic patch cable on the 3rd floor switchboard and rebooted router access points. Verified connectivity with students.',
      createdDate: getPastDate(15),
      updatedDate: getPastDate(14),
      history: [
        { action: 'SUBMITTED', description: 'Complaint submitted.', timestamp: getPastDate(15), updatedBy: student1._id },
        { action: 'ASSIGNED', description: 'Assigned to IT Department.', timestamp: getPastDate(15), updatedBy: adminUser._id },
        { action: 'IN_PROGRESS', description: 'Staff is troubleshooting routers.', timestamp: getPastDate(14), updatedBy: itStaff._id },
        { action: 'RESOLVED', description: 'Patch cables replaced and tested.', timestamp: getPastDate(14), updatedBy: itStaff._id }
      ]
    });

    // Closed Complaint with Feedback
    const c2 = await Complaint.create({
      complaintId: 'RX-1002',
      title: 'Water Seepage in Laboratory 201',
      description: 'Water is dripping from the ceiling right above the electronics experimental benches in Lab 201. This is a hazardous situation for short circuits.',
      category: 'Water Supply',
      location: 'Main Academic Building, Lab 201',
      priority: 'critical',
      status: 'closed',
      studentReference: student2._id,
      assignedDepartment: facilityDept._id,
      assignedStaff: facilityStaff._id,
      resolutionNotes: 'Located leaking valve on the floor above, replaced rusted washers, and dried the laboratory ceiling area.',
      createdDate: getPastDate(30),
      updatedDate: getPastDate(28),
      history: [
        { action: 'SUBMITTED', description: 'Complaint submitted.', timestamp: getPastDate(30), updatedBy: student2._id },
        { action: 'ASSIGNED', description: 'Assigned to Facility Department.', timestamp: getPastDate(30), updatedBy: adminUser._id },
        { action: 'IN_PROGRESS', description: 'Staff analyzing ceilings and pipe lines.', timestamp: getPastDate(29), updatedBy: facilityStaff._id },
        { action: 'RESOLVED', description: 'Leaking valve replaced and sealed.', timestamp: getPastDate(28), updatedBy: facilityStaff._id },
        { action: 'CLOSED', description: 'Student verified and closed complaint.', timestamp: getPastDate(28), updatedBy: student2._id }
      ]
    });

    await Feedback.create({
      complaintReference: c2._id,
      studentFeedback: 'Prompt action! The ceiling leakage was fixed, and the lab is safe to use again. Thank you.',
      rating: 5,
      timestamp: getPastDate(28)
    });

    // In Progress Complaint (Hostel Fan damaged)
    await Complaint.create({
      complaintId: 'RX-1003',
      title: 'Ceiling Fan making screeching noise and vibrating',
      description: 'The ceiling fan in Room 304 Block A is making a loud screeching metal noise and vibrating vigorously, making it unsafe to sit underneath.',
      category: 'Electricity',
      location: 'Block A Hostel, Room 304',
      priority: 'medium',
      status: 'in_progress',
      studentReference: student1._id,
      assignedDepartment: facilityDept._id,
      assignedStaff: facilityStaff._id,
      createdDate: getPastDate(5),
      updatedDate: getPastDate(4),
      history: [
        { action: 'SUBMITTED', description: 'Complaint submitted.', timestamp: getPastDate(5), updatedBy: student1._id },
        { action: 'ASSIGNED', description: 'Assigned to Facility Department.', timestamp: getPastDate(5), updatedBy: adminUser._id },
        { action: 'IN_PROGRESS', description: 'Parts ordered, awaiting new capacitor and bearing.', timestamp: getPastDate(4), updatedBy: facilityStaff._id }
      ]
    });

    // Unassigned Submitted Complaint (Cafeteria food issues)
    await Complaint.create({
      complaintId: 'RX-1004',
      title: 'Cold food and unhygienic tables in Canteen 2',
      description: 'The lunch served in Canteen 2 is cold, and the service tables are dirty and full of flies. Better cleaning is immediately required.',
      category: 'Cafeteria',
      location: 'Student Hub Canteen 2',
      priority: 'medium',
      status: 'submitted',
      studentReference: student2._id,
      assignedDepartment: cafeteriaDept._id,
      createdDate: getPastDate(2),
      history: [
        { action: 'SUBMITTED', description: 'Complaint submitted.', timestamp: getPastDate(2), updatedBy: student2._id }
      ]
    });

    // Add some older complaints in past months to create monthly trend analytics
    const generateHistoricalComplaint = async (title, category, status, monthsAgo, rating) => {
      const complaintDate = new Date();
      complaintDate.setMonth(complaintDate.getMonth() - monthsAgo);
      const randDay = Math.floor(Math.random() * 20) + 1;
      complaintDate.setDate(randDay);

      const resDate = new Date(complaintDate);
      resDate.setDate(resDate.getDate() + 2); // resolved 2 days later

      const cId = `RX-${1000 + (await Complaint.countDocuments()) + 1}`;
      const comp = await Complaint.create({
        complaintId: cId,
        title,
        description: `This is a pre-seeded complaint for analytical testing of ${category} category in past months.`,
        category,
        location: 'Campus General Area',
        priority: 'medium',
        status,
        studentReference: student1._id,
        assignedDepartment: facilityDept._id,
        createdDate: complaintDate,
        updatedDate: status === 'closed' || status === 'resolved' ? resDate : complaintDate,
        history: [
          { action: 'SUBMITTED', description: 'Submitted.', timestamp: complaintDate },
          { action: 'RESOLVED', description: 'Resolved.', timestamp: resDate }
        ]
      });

      if (status === 'closed' && rating) {
        await Feedback.create({
          complaintReference: comp._id,
          studentFeedback: 'Seeded feedback reviews.',
          rating,
          timestamp: resDate
        });
      }
    };

    // March, April, May complaint records for Recharts
    await generateHistoricalComplaint('Projector display blank in Room 102', 'Classroom', 'closed', 4, 4);
    await generateHistoricalComplaint('Corridor lights flickering', 'Electricity', 'closed', 4, 3);
    await generateHistoricalComplaint('WiFi disconnected in Library', 'WiFi & Internet', 'closed', 3, 5);
    await generateHistoricalComplaint('Leaky taps in ground floor washrooms', 'Water Supply', 'closed', 2, 4);
    await generateHistoricalComplaint('Security camera broken at Main Gate', 'Security', 'resolved', 1);
    await generateHistoricalComplaint('Hostel corridor trash bins overflowing', 'Sanitation', 'submitted', 1);

    // Write seeding activity log
    await ActivityLog.create({
      user: adminUser._id,
      action: 'SYSTEM_SEEDING',
      description: 'System seeded with default users, departments, and historical complaints data.',
    });

    console.log('Database successfully seeded with dummy records!');
    mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Seeding failure:', error);
    process.exit(1);
  }
};

seedData();
