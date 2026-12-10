# TaskFlow – Smart Task Management System

**Plan. Prioritize. Progress.**

**MCA Academic Project — KIET Group of Institutions**

TaskFlow is a production-ready, full-stack **MERN (MongoDB, Express.js, React.js, Node.js)** smart task management and productivity analytics application built from Google Stitch UI/UX designs (**Project ID:** `12477500577886095514`).

---

## 1. Project Overview

TaskFlow helps individuals plan daily work, prioritize deliverables, manage deadlines across interactive Kanban, List, and Calendar views, monitor personal productivity trends with real-time charts, and receive smart due-date and high-priority reminders—all persisted in MongoDB with user-isolated authentication.

---

## 2. Problem Statement

Students, developers, and independent professionals often track tasks across scattered notes, static checklists, or overly complex enterprise project tools. Existing lightweight checklists rarely combine visual workflow stages, deadline calendars, automated overdue/due-soon reminders, and quantitative completion analytics in a single responsive, theme-aware workspace.

---

## 3. Objectives

- Provide an intuitive, distraction-free personal task workspace built with clean visual hierarchy and full Light/Dark mode support.
- Deliver multi-view task synchronization across **Kanban Board**, **My Tasks** list, **Task Calendar**, **Analytics & Reporting**, and **User Profile** from a single MongoDB source of truth.
- Enforce strict multi-user data isolation using JWT authentication, hashed credentials, request sanitization, HTTP security headers, and rate limiting.
- Achieve fast client load performance via route-level code splitting (`React.lazy` / `Suspense`) and isolated chart chunk bundling.

---

## 4. Key Features

- **Authentication & Workspace Isolation:** JWT-based registration and login (`bcryptjs` password hashing), configurable session persistence (`Keep me signed in for 14 days`), and newly registered users starting cleanly with an empty workspace.
- **Dashboard (My Task Board):** 3-column Kanban workflow (`To Do`, `In Progress`, `Completed`) with HTML5 drag-and-drop, optimistic status updates with automatic rollback on API failure, real-time summary KPIs, search, and priority filtering.
- **My Tasks View:** Tabbed views (`All Open`, `Due Soon`, `High Priority`, `Completed`), server-side search, sorting (`dueDate`, `priority`, `createdAt`, `title`), pagination, and one-click completion toggles.
- **Task Calendar:** Interactive monthly grid with month navigation (`Prev` / `Today` / `Next`), priority filters, color-coded task indicators, and a Selected Day Agenda panel with date-prefilled task creation.
- **Analytics & Reporting:** Real-time KPI cards, Task Status Overview, Priority Distribution (largest-remainder exact percentages), 7-day **Weekly Task Activity** Recharts bar chart, and sorted **Task Schedule** table filterable by timeframe (`All Time`, `Last 7 Days`, `Last 30 Days`, `This Month`) and priority.
- **Smart Notifications & Activity Trail:** Automatic due-soon (`today` / `tomorrow`) and overdue high-priority alerts governed by user notification preferences, duplicate-prevention guards, and an 8-item recent activity timeline on Profile.
- **Settings & Preferences:** Persistent theme switching (`light` / `dark`), default home view, default task priority, compact card density, optional `TSK-XXX` ID visibility, and notification alert toggles.

---

## 5. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 7, Tailwind CSS, React Router DOM v7, Axios, Recharts, Lucide React |
| **Backend** | Node.js, Express.js, Helmet, `express-rate-limit`, CORS, `dotenv` |
| **Database** | MongoDB, Mongoose ODM |
| **Authentication & Security** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, custom NoSQL injection/null-byte sanitizer |

---

## 6. System Architecture

```text
┌─────────────────────────────┐        HTTPS / JSON (Axios)        ┌────────────────────────────────────┐
│   React 18 + Vite SPA       │  ───────────────────────────────▶  │   Express.js REST API (Node.js)    │
│   (Vercel Static + SPA)     │     Authorization: Bearer JWT      │   (Render Web Service)             │
│   - Lazy-loaded Routes      │     X-Client-Date: YYYY-MM-DD      │   - Helmet + CORS Allowlist        │
│   - Optimistic Kanban UI    │  ◀───────────────────────────────  │   - Rate Limiter & Input Sanitizer │
└─────────────────────────────┘                                    │   - Auth Protect & Controllers     │
                                                                   └─────────────────┬──────────────────┘
                                                                                     │ Mongoose ODM
                                                                                     ▼
                                                                   ┌────────────────────────────────────┐
                                                                   │       MongoDB / MongoDB Atlas      │
                                                                   │   Collections: users, tasks,       │
                                                                   │   notifications, activitylogs      │
                                                                   └────────────────────────────────────┘
```

### Date-Only Due Date & Deadline Semantics
- Due dates (`YYYY-MM-DD`) are stored as UTC midnight (`YYYY-MM-DDT00:00:00.000Z`) and represent a calendar deadline at the end of that day (`23:59:59.999`).
- Axios attaches the client's local calendar date (`X-Client-Date: YYYY-MM-DD`) via [api.js](frontend/src/services/api.js), ensuring `Overdue` (`dueDate < todayISO`) and `Due Soon` (`todayISO <= dueDate <= tomorrowISO`) match consistently across Dashboard, My Tasks, Notifications, and Calendar regardless of hosting server timezone.

---

## 7. Project Folder Structure

```text
WEB DEV/
├── .gitignore                        # Excludes node_modules, .env files, dist/, logs, and backups
├── package.json                      # Root convenience scripts
├── README.md                         # Project & deployment documentation
├── backend/
│   ├── .env.example                  # Backend environment variable template
│   ├── package.json
│   ├── server.js                     # Express app, Helmet, CORS, rate limiting & graceful shutdown
│   ├── config/
│   │   ├── db.js                     # MongoDB Mongoose connection
│   │   └── env.js                    # JWT helpers & production environment validation
│   ├── middleware/
│   │   ├── auth.js                   # JWT verification middleware (`protect`)
│   │   ├── sanitize.js               # NoSQL `$`/`.` operator & null-byte request sanitizer
│   │   └── errorHandler.js           # 404 & centralized JSON error handler
│   ├── models/
│   │   ├── User.js                   # Account credentials (bcryptjs), preferences & taskCounter
│   │   ├── Task.js                   # Task schema, compound indexes & client serializer
│   │   ├── Notification.js           # System, due-soon, overdue, high-priority & completion alerts
│   │   └── ActivityLog.js            # User activity audit trail
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── taskController.js
│   │   ├── userController.js
│   │   ├── analyticsController.js
│   │   └── notificationController.js
│   ├── routes/
│   │   ├── authRoutes.js             # Auth endpoints with dedicated auth rate limiter
│   │   ├── taskRoutes.js
│   │   ├── userRoutes.js
│   │   ├── analyticsRoutes.js
│   │   └── notificationRoutes.js
│   └── utils/
│       └── dateBounds.js             # Shared date-only deadline & timezone window helpers
└── frontend/
    ├── .env.example                  # Frontend Vite environment template
    ├── vercel.json                   # Vercel SPA fallback rewrite rules
    ├── index.html                    # Page title, meta description & SVG favicon
    ├── vite.config.js                # Vendor & Recharts chunk splitting configuration
    ├── tailwind.config.js            # TaskFlow design tokens & typography
    ├── public/
    │   └── favicon.svg               # TaskFlow green Kanban SVG favicon
    └── src/
        ├── index.css                 # CSS variables for Light & Dark themes
        ├── main.jsx
        ├── App.jsx                   # React.lazy routes + Suspense fallback
        ├── services/
        │   └── api.js                # Axios instance, base URL normalizer, JWT & X-Client-Date headers
        ├── context/
        │   ├── AuthContext.jsx       # Session state, theme persistence & legacy key migration
        │   └── ToastContext.jsx      # Toast notifications & confirmation modal
        ├── utils/
        │   └── date.js               # Date formatting, priority labels & avatar initials
        ├── components/
        │   ├── Navbar.jsx
        │   ├── PriorityBadge.jsx
        │   ├── ProtectedRoute.jsx
        │   ├── TaskCard.jsx
        │   └── TaskFormModal.jsx
        └── pages/
            ├── LoginPage.jsx
            ├── RegisterPage.jsx
            ├── DashboardPage.jsx
            ├── MyTasksPage.jsx
            ├── CalendarPage.jsx
            ├── AnalyticsPage.jsx
            ├── SettingsPage.jsx
            └── ProfilePage.jsx
```

---

## 8. Database Models (MongoDB / Mongoose)

### `User`
- `fullName` (String, required, 2–80 chars), `email` (String, unique, lowercase), `password` (String, `bcryptjs` hashed, `select: false`)
- `location`, `bio`, `taskCounter` (Number, default `100` for sequential `TSK-101+` codes)
- `preferences`: `{ defaultView, defaultPriority, compactDensity, showTaskIds, dueDateReminders, highPriorityAlerts, theme }`

### `Task`
- `taskCode` (String, indexed), `title` (String, required, max 160), `description` (String, max 2000)
- `status` (`To Do` | `In Progress` | `Completed`), `priority` (`High` | `Med` | `Low`)
- `dueDate` (Date | null), `owner` (ObjectId -> `User`, indexed), `completedAt` (Date | null)
- **Compound Indexes:** `{ owner: 1, status: 1, priority: 1 }`, `{ owner: 1, dueDate: 1 }`, `{ owner: 1, createdAt: -1 }`

### `Notification`
- `user` (ObjectId -> `User`), `task` (ObjectId -> `Task` | null)
- `type` (`due_soon` | `overdue` | `high_priority` | `task_completed` | `system`)
- `title`, `message`, `isRead` (Boolean), timestamps; indexed on `{ user: 1, createdAt: -1 }` and `{ user: 1, task: 1, type: 1 }`

### `ActivityLog`
- `user` (ObjectId -> `User`), `task` (ObjectId -> `Task` | null)
- `taskCode`, `taskTitle`, `action`, timestamps; indexed on `{ user: 1, createdAt: -1 }`

---

## 9. RESTful API Documentation

Base URL: `<VITE_API_URL>` (default local: `http://localhost:5000/api`)

| Group | Method & Path | Description | Auth |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /health` | Server & MongoDB connection check (`200` / `503`) | Public |
| **Auth** | `POST /auth/register` | Register account with empty workspace + welcome alert (rate-limited) | Public |
| **Auth** | `POST /auth/login` | Authenticate user and issue JWT (`14d` or `JWT_EXPIRE`, rate-limited) | Public |
| **Auth** | `POST /auth/logout` | Protected sign-out acknowledgement | JWT |
| **Auth** | `GET /auth/me` | Return authenticated user profile & preferences | JWT |
| **Tasks** | `GET /tasks` | Query owner's tasks (`search`, `status`, `priority`, `dueFilter`, `sortBy`, `sortOrder`, `page`, `limit`) | JWT |
| **Tasks** | `POST /tasks` | Create task (`TSK-XXX`), log activity, create high-priority alert if enabled | JWT |
| **Tasks** | `GET /tasks/:id` | Retrieve single task owned by user | JWT |
| **Tasks** | `PUT /tasks/:id` | Update task fields & completion timestamp | JWT |
| **Tasks** | `PATCH /tasks/:id/status` | Update task status (`To Do`, `In Progress`, `Completed`) | JWT |
| **Tasks** | `DELETE /tasks/:id` | Delete task and linked task notifications | JWT |
| **Analytics** | `GET /analytics/dashboard` | Dashboard counts (`total`, `todo`, `inProgress`, `completed`, `highOpen`, `overdue`, `dueSoon`, `completionRate`) | JWT |
| **Analytics** | `GET /analytics/overview` | Filterable KPIs, status/priority breakdowns, 7-day activity & schedule | JWT |
| **Users** | `GET /users/profile` | Profile details, task metrics & latest 8 activity logs | JWT |
| **Users** | `PUT /users/profile` | Update user profile details | JWT |
| **Users** | `GET /users/settings` | Retrieve user workspace & notification preferences | JWT |
| **Users** | `PUT /users/settings` | Save profile, appearance, board & notification preferences | JWT |
| **Notifications** | `GET /notifications` | Sync due reminders (respecting preferences) & list recent alerts | JWT |
| **Notifications** | `PATCH /notifications/read-all` | Mark all unread notifications as read | JWT |
| **Notifications** | `PATCH /notifications/:id/read` | Mark single notification as read | JWT |
| **Notifications** | `DELETE /notifications/:id` | Dismiss notification | JWT |

---

## 10. Local Installation & Environment Setup

### Prerequisites
- **Node.js** v18+
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection string

### 1. Install Dependencies
```bash
npm --prefix backend install
npm --prefix frontend install
```

### 2. Configure Environment Variables
Copy the provided templates and fill in your local values (never commit `.env` files):

`backend/.env` (from [backend/.env.example](backend/.env.example)):
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

`frontend/.env` (from [frontend/.env.example](frontend/.env.example)):
```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Run Backend & Frontend Locally
```bash
# Terminal 1 — Backend API (nodemon)
npm run dev:backend

# Terminal 2 — Frontend Vite Dev Server
npm run dev:frontend
```

---

## 11. Security Features

- **HTTP Security Headers:** Configured with `helmet` across all API responses.
- **Rate Limiting:** Dedicated stricter rate limiter on `/api/auth/login` and `/api/auth/register` plus general API throttling via `express-rate-limit`.
- **NoSQL Injection & Input Sanitization:** Custom `sanitizeInputs` middleware recursively removes `$`-prefixed keys, dotted keys, and null bytes from `req.body`, `req.query`, and `req.params`, paired with strict string/email validation in controllers.
- **CORS Allowlist:** Strict origin validation in production against configured `CLIENT_URL` entries; wildcard origins are disallowed when `credentials: true`.
- **Password & Token Security:** `bcryptjs` salt-and-hash storage (`password` excluded via `select: false`), signed JWT verification on every protected endpoint, user-scoped MongoDB queries (`owner: req.user._id`), and fail-fast startup validation rejecting missing or weak secrets in `NODE_ENV=production`.

---

## 12. Testing Instructions

```bash
# Build frontend for production and inspect optimized chunks
npm --prefix frontend run build

# Run dependency vulnerability audit
npm --prefix backend audit
npm --prefix frontend audit

# Start production backend locally (requires production env vars if NODE_ENV=production)
npm --prefix backend start
```

---

## 13. Deployment Guide (GitHub + MongoDB Atlas + Render + Vercel)

1. **GitHub:** Push the clean repository (ensure `.gitignore` excludes `node_modules/`, `.env`, `dist/`, and backup/test files while keeping `.env.example` and `frontend/vercel.json`).
2. **MongoDB Atlas:** Create a cluster, configure a database user and network allowlist, and copy the SRV connection string (`mongodb+srv://<user>:<password>@<cluster>/pineboard_tasks?retryWrites=true&w=majority`).
3. **Render (Backend Web Service):**
   - Root Directory: `backend`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment Variables: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET` (strong 32+ char secret), `JWT_EXPIRE=7d`, `CLIENT_URL=https://<your-vercel-domain>.vercel.app` (Render injects `PORT` automatically).
   - Verify health check at `https://<your-render-service>.onrender.com/api/health`.
4. **Vercel (Frontend SPA):**
   - Root Directory: `frontend`
   - Framework Preset: `Vite` (`npm run build`, Output Directory: `dist`)
   - Environment Variable: `VITE_API_URL=https://<your-render-service>.onrender.com/api`
   - SPA routing for direct route visits and browser refreshes is handled by [vercel.json](frontend/vercel.json).

---

## 14. Screenshots

> Capture final screenshots from your deployed or local instance (Dashboard Kanban, My Tasks, Task Calendar, Analytics & Reporting, Settings, and Dark Mode) and add them under `docs/screenshots/` before final academic submission.

---

## 15. Future Scope

- Email-based password reset tokens and verification links.
- Role-based collaborative workspaces and shared task comments.
- Recurring task schedules and calendar `.ics` export.
- Automated CI test pipeline via GitHub Actions.
