# ResolveX - Smart Campus Complaint Portal

ResolveX is an enterprise-grade, full-stack complaint management application designed for colleges and universities. The platform establishes a transparent complaint tracking ecosystem where students can file issues, which are automatically classified and prioritized using Gemini AI, and routes them directly to corresponding maintenance departments. Real-time updates sync dashboards instantly using WebSockets, and admins can export advanced analytical reports.

---

## 1. Project Technology Stack

- **Frontend**: React.js, Tailwind CSS, React Router v6, Axios, React Hook Form, Recharts, Framer Motion, Socket.io-client, Lucide Icons.
- **Backend**: Node.js, Express.js, Socket.io, Nodemailer, PDFKit (for PDF reports compilation).
- **Database**: MongoDB Atlas / Local MongoDB, Mongoose.
- **Authentication**: JSON Web Tokens (JWT), Role-Based Access Control (RBAC), Bcrypt password hashing.
- **AI Automation**: Google Gemini AI API SDK (`@google/generative-ai`) with built-in regex rules fallback engine.
- **Cloud Storage**: Cloudinary (for evidence images and PDF documentation uploads) with a local disk backup fallback.

---

## 2. Directory Folder Structure

```text
ResolveX/
├── backend/
│   ├── config/
│   │   ├── db.js                 # MongoDB connection setup
│   │   └── cloudinary.js         # Multer + Cloudinary configurations
│   ├── controllers/
│   │   ├── authController.js     # User registration, JWT signing, profile updates
│   │   ├── complaintController.js  # Complaint workflow status transitions & comments
│   │   ├── departmentController.js # Department management routes logic
│   │   └── analyticsController.js # Dashboard aggregates & PDF/CSV exporters
│   ├── middleware/
│   │   ├── authMiddleware.js     # JWT validation and role checks
│   │   └── errorMiddleware.js    # Express error handler
│   ├── models/
│   │   ├── User.js               # User schema with bcrypt hooks
│   │   ├── Complaint.js          # Complaint details & history timeline array
│   │   ├── Department.js         # Category mappings & staff allocations
│   │   ├── Notification.js       # System notifications database
│   │   ├── Feedback.js           # Student rating assessments
│   │   └── ActivityLog.js        # Audit trail logs
│   ├── routes/
│   │   ├── authRoutes.js         # mapping authentication endpoints
│   │   ├── complaintRoutes.js    # mapping complaint lifecycle files endpoints
│   │   ├── departmentRoutes.js   # mapping department config endpoints
│   │   └── analyticsRoutes.js    # mapping metrics and file exporters endpoints
│   ├── utils/
│   │   ├── aiHelper.js           # Gemini AI triage & Jaccard duplicates scanner
│   │   └── email.js              # Nodemailer email alert templates
│   ├── .env                      # local environment configurations
│   ├── package.json
│   ├── seed.js                   # Seed script database bootstrapper
│   ├── server.js                 # HTTP Server & Socket.io coordinator
│   └── test.js                   # Integration validation suite
└── frontend/
    ├── src/
    │   ├── components/           # ThemeToggle, Sidebar, Navbar, Timeline
    │   ├── context/              # AuthContext, ThemeContext, SocketContext
    │   ├── pages/
    │   │   ├── Login.jsx         # Credentials login forms
    │   │   ├── Register.jsx      # Student registration forms
    │   │   ├── Profile.jsx       # Phone, name, and avatar settings
    │   │   ├── Student/          # StudentDashboard, SubmitComplaint, ComplaintDetails
    │   │   ├── Staff/            # StaffDashboard, StaffComplaintDetails
    │   │   └── Admin/            # AdminDashboard, ManageUsers, ManageDepartments, SystemAnalytics
    │   ├── services/
    │   │   └── api.js            # Axios client instance with JWT injectors
    │   ├── App.jsx               # React Router & protected routes mapping
    │   ├── index.css             # Tailwind utilities & glassmorphism variables
    │   └── main.jsx              # React DOM renderer
    ├── package.json
    ├── tailwind.config.js        # custom SaaS colors mapping config
    └── vite.config.js
```

---

## 3. Entity-Relationship Diagram (ERD)

Below is the database relationship schema visualized using Mermaid syntax:

```mermaid
erDiagram
    User {
        ObjectId _id PK
        String fullName
        String email UK
        String phoneNumber
        String studentId
        String department
        String role "student | staff | admin"
        String profileImage
        String password
        Boolean isActive
        Date createdDate
    }
    Department {
        ObjectId _id PK
        String name UK
        String head
        ObjectIdArray staffMembers "FK User"
        StringArray categories
        Date createdDate
    }
    Complaint {
        ObjectId _id PK
        String complaintId UK
        String title
        String description
        String category
        String location
        String priority "low | medium | high | critical"
        String status "submitted | assigned | in_progress | resolved | closed"
        StringArray images
        ObjectId studentReference "FK User"
        ObjectId assignedDepartment "FK Department"
        ObjectId assignedStaff "FK User"
        CommentArray comments
        String resolutionNotes
        StringArray resolutionImages
        HistoryArray history
        Date createdDate
        Date updatedDate
    }
    Notification {
        ObjectId _id PK
        ObjectId userReference "FK User"
        String message
        String type
        Boolean isRead
        ObjectId complaintReference "FK Complaint"
        Date timestamp
    }
    Feedback {
        ObjectId _id PK
        ObjectId complaintReference "FK Complaint"
        String studentFeedback
        Number rating
        Date timestamp
    }
    ActivityLog {
        ObjectId _id PK
        ObjectId user "FK User"
        String action
        String description
        Date timestamp
    }

    User ||--o{ Complaint : submits
    User ||--o{ Complaint : resolved_by
    User ||--o{ Notification : receives
    User ||--o{ ActivityLog : logs
    Department ||--o{ User : contains
    Department ||--o{ Complaint : routes_to
    Complaint ||--o{ Feedback : receives
    Complaint ||--o{ Notification : logs
```

---

## 4. API Endpoints Documentation

All endpoints (except login/signup) require a valid JSON Web Token sent in the request header format:
`Authorization: Bearer <JWT_TOKEN>`

### 4.1 Authentication Endpoints (`/api/auth`)
- **`POST /register`**: Registers a student (public) or staff/admin (Admin authorization only).
  - Body: `{ fullName, email, phoneNumber, studentId, password }`
- **`POST /login`**: Authenticates user.
  - Body: `{ email, password }`
  - Response: `{ _id, fullName, email, role, token }`
- **`GET /profile`**: Returns current authenticated user metadata.
- **`PUT /profile`**: Updates personal metadata, password, or avatar selection.
  - Body: `{ fullName, phoneNumber, profileImage, password }`
- **`GET /users`** [Admin only]: Lists all registered student and staff accounts.
- **`PUT /users/:id/status`** [Admin only]: Toggles user active/deactivated lock status.

### 4.2 Department Endpoints (`/api/departments`)
- **`GET /`**: Lists all campus departments, their heads, and assigned operators.
- **`POST /`** [Admin only]: Registers a new department.
  - Body: `{ name, head, categories: [] }`
- **`PUT /:id`** [Admin only]: Modifies department name, head, staff roster, and categories.
- **`DELETE /:id`** [Admin only]: Deletes a department and removes routing values.

### 4.3 Complaint Endpoints (`/api/complaints`)
- **`POST /`** [Student only]: Submits a complaint. Accepts multipart files (images evidence).
  - Multi-form: `{ title, description, location, selectedCategory, images }`
  - Response: `{ complaint, duplicates: [], aiSummary, aiSuggestion }`
- **`GET /student`** [Student only]: Lists complaints filed by the logged-in student.
- **`GET /staff`** [Staff only]: Lists complaints routed to the staff's department or claimed by them.
- **`GET /admin`** [Admin only]: Lists all system complaints.
- **`GET /:id`**: Fetches complaint details, including chat logs, history timelines, and attachments.
- **`PUT /:id/assign`** [Admin only]: Allocates complaint to a department and specific staff.
  - Body: `{ departmentId, staffId, priority }`
- **`PUT /:id/status`** [Staff/Admin]: Updates status progress (`in_progress`, `resolved`). Accepts resolution proof files.
  - Multi-form: `{ status, remarks, resolutionImages }`
- **`PUT /:id/close`** [Student only]: Marks resolved ticket as closed with satisfaction ratings.
  - Body: `{ rating, feedback }`
- **`POST /:id/comments`**: Adds message comment. Accepts single file attachment.
  - Multi-form: `{ message, attachment }`

### 4.4 Analytics Endpoints (`/api/analytics`)
- **`GET /dashboard`**: Returns role-specific metric counters and performance ratios.
- **`GET /categories`**: Returns number of incidents grouped by category.
- **`GET /departments`** [Admin only]: Returns department-specific resolution rates and workload loads.
- **`GET /trends`** [Admin only]: Monthly submission/resolution counts.
- **`GET /activity`** [Admin only]: Fetches audit logs list.
- **`GET /export`** [Admin only]: Downloads custom Excel/CSV or PDF summary reports.
  - Query parameters: `format=csv | pdf`, `status`, `category`, `priority`.

---

## 5. Setting Up the Project Locally

### Prerequisites
- Install **Node.js** (v18 or higher recommended).
- Ensure a local instance of **MongoDB** is running, or obtain a **MongoDB Atlas** URI link.

### Backend Setup
1. Open a terminal and navigate to the `backend/` folder.
2. Initialize dependencies:
   ```bash
   npm install --legacy-peer-deps
   ```
3. Establish environment configurations:
   Create a `.env` file (copied from `.env.example`) and fill in:
   - `MONGODB_URI` (defaults to `mongodb://127.0.0.1:27017/resolve_x`)
   - `JWT_SECRET` (defaults to `resolve_x_secret_key_2026`)
   - `GEMINI_API_KEY` (Optional: AI triage falls back to keyword parser without failing if not set)
4. Seed the database with mock records:
   ```bash
   node seed.js
   ```
5. Run the integration test suite:
   ```bash
   node test.js
   ```
6. Start the server (runs on port 5000):
   ```bash
   npm run dev
   ```

### Frontend Setup
1. Open a terminal and navigate to the `frontend/` folder.
2. Install client dependencies:
   ```bash
   npm install --legacy-peer-deps
   ```
3. Initialize the development variables:
   Verify `frontend/.env` contains:
   ```text
   VITE_API_URL=http://localhost:5000/api
   VITE_SOCKET_URL=http://localhost:5000
   ```
4. Boot the React client server:
   ```bash
   npm run dev
   ```
5. Open your browser to `http://localhost:5173`.
