# ClientFlow – Full-Stack Customer Relationship Management (CRM) System

## 1. Project Introduction
**ClientFlow** is a full-stack enterprise Customer Relationship Management (CRM) web application built with the **MERN stack** (MongoDB, Express.js, React.js with Vite, and Node.js). It centralizes customer records, lead funnels, sales deal pipelines, follow-up tasks, interaction histories, team management, and real-time business analytics behind role-based access control (RBAC) and HttpOnly cookie JWT authentication.

---

## 2. Problem Statement
Growing sales teams frequently lose visibility across scattered spreadsheets, disconnected email threads, and manual follow-ups. Without centralized ownership, lead conversion tracking, and role-scoped reporting, managers cannot accurately forecast pipeline revenue and sales representatives risk duplicating outreach or missing critical deadlines.

---

## 3. Objectives
- Provide a unified workspace for managing customers, leads, deals, tasks, and manual interaction history.
- Enforce strict backend **Role-Based Access Control (RBAC)** and **record-level ownership** across **Admin**, **Manager**, and **Sales Employee** roles.
- Deliver real-time analytics and downloadable reports powered by MongoDB aggregation pipelines rather than static data.
- Maintain clean separation between the React frontend (`frontend/`) and Express REST API (`backend/`) using centralized Axios requests and HttpOnly JWT cookie authentication.

---

## 4. Features
- **Secure Authentication & RBAC**: JWT stored in `HttpOnly` cookies, `bcryptjs` password hashing, rate-limited auth endpoints, and public registration locked to the `sales` role.
- **Customer Management**: Full CRUD, search by name/email/company, status & owner filters, pagination, and a dedicated Customer Profile page showing associated deals, tasks, and interaction history.
- **Lead Management & Atomic Conversion**: Full CRUD, status tracking (`new -> contacted -> qualified -> converted`, plus `lost` and `disqualified`), status transition audit history, and atomic lead-to-customer conversion with duplicate-conversion prevention.
- **Sales Pipeline (Kanban + Table)**: 6-stage sales pipeline (`Prospecting`, `Contact`, `Proposal`, `Negotiation`, `Won`, `Lost`) with drag-and-drop and dropdown stage updates. Only `Won` deals count toward realized revenue.
- **Tasks & Follow-ups**: Filterable task views (`Overdue`, `Today's Tasks`, `Upcoming`, `Pending`, `Completed`), priority badges, and automatic deadline/overdue notifications.
- **Activity History**: Chronological logging of manually recorded calls, emails, meetings, and notes linked to customers or leads.
- **Live Dashboard & Recharts Analytics**: 7 live KPI cards and 5 Recharts visualizations (Monthly Won Revenue, Lead Status Distribution, Sales Pipeline by Stage, Monthly Customer Growth, Employee Revenue Performance).
- **Reports & CSV Export**: Sales, Lead Conversion, and Employee Productivity reports with `Today`, `Last 7 Days`, `Last 30 Days`, `This Month`, and `Custom Date Range` filters plus CSV export.
- **Team Management**: Admin and Manager employee directory, workload stats, account activation/deactivation, and Admin-only employee creation and role management.
- **In-App Notifications**: Database-backed notifications for task assignments, upcoming/overdue deadlines, lead assignments, and deal updates.

---

## 5. Technology Stack
### Frontend
- React 19 (Vite 8)
- Tailwind CSS v4 (`@tailwindcss/vite`)
- React Router DOM v7
- Axios (`withCredentials: true`)
- React Hook Form + Zod (`@hookform/resolvers`)
- Recharts
- Lucide React
- React Hot Toast
- `date-fns`

### Backend
- Node.js & Express.js
- MongoDB / MongoDB Atlas + Mongoose
- JSON Web Tokens (`jsonwebtoken`) + `cookie-parser`
- `bcryptjs`
- Zod request validation
- `helmet`, `cors`, `express-rate-limit`, `morgan`

---

## 6. System Architecture
```
+---------------------------+        HTTPS / REST (JSON + HttpOnly Cookie)        +---------------------------+
|   React + Vite Frontend   |  <----------------------------------------------->  |  Express.js REST Backend  |
|  (http://localhost:5173)  |         Axios (withCredentials: true)               |  (http://localhost:5000)  |
+---------------------------+         CORS (exact origin + credentials)           +-------------+-------------+
                                                                                                |
                                                                                          Mongoose ODM
                                                                                                |
                                                                                  +-------------v-------------+
                                                                                  |   MongoDB / Atlas DB      |
                                                                                  +---------------------------+
```

---

## 7. Folder Structure
```text
ClientFlow/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── charts/          # Recharts visualizations
│   │   │   ├── common/          # Badge, ConfirmDialog, EmptyState, ErrorState, Loader, Modal, Pagination
│   │   │   ├── customers/       # CustomerFormModal
│   │   │   ├── dashboard/       # KpiCard
│   │   │   ├── deals/           # DealFormModal
│   │   │   ├── layout/          # AppLayout, Navbar, Sidebar
│   │   │   ├── leads/           # LeadFormModal
│   │   │   └── tasks/           # TaskFormModal
│   │   ├── context/             # AuthContext.jsx
│   │   ├── hooks/               # useDebounce.js
│   │   ├── pages/               # auth/ (Login, Register), Dashboard, Customers, CustomerDetails, Leads, Deals, Tasks, Activities, Reports, Team, Notifications, Settings
│   │   ├── routes/              # AppRoutes.jsx, ProtectedRoute.jsx
│   │   ├── services/            # api.js + domain service modules
│   │   └── utils/               # formatters.js
│   ├── .env.example
│   ├── vercel.json
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── config/db.js
│   ├── controllers/             # 10 domain controllers
│   ├── middleware/              # authMiddleware, roleMiddleware, validateMiddleware, errorMiddleware, notFoundMiddleware
│   ├── models/                  # User, Customer, Lead, Deal, Task, Activity, Notification
│   ├── postman/                 # ClientFlow_CRM.postman_collection.json
│   ├── routes/                  # 10 Express route modules
│   ├── tests/api.test.js        # Automated Supertest + node:test suite
│   ├── utils/                   # apiResponse, notificationHelper, permissions, seed, tokenUtils
│   ├── validators/              # Zod schemas for every request payload
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── render.yaml
├── .gitignore
└── README.md
```

---

## 8. Database Schema
- **User**: `name`, `email` (unique), `phone`, `password` (hashed, `select: false`), `role` (`admin | manager | sales`), `isActive`, timestamps.
- **Customer**: `name`, `email`, `phone`, `company`, `industry`, `address`, `status` (`active | inactive`), `assignedTo` (ref `User`), `createdBy` (ref `User`), `notes`, timestamps.
- **Lead**: `name`, `email`, `phone`, `company`, `source`, `status`, `priority`, `assignedTo`, `createdBy`, `notes`, `convertedCustomer` (ref `Customer`), `statusHistory`, timestamps.
- **Deal**: `title`, `customer` (ref `Customer`), `lead` (ref `Lead`), `value`, `stage`, `expectedCloseDate`, `assignedTo`, `createdBy`, `description`, `wonAt`, timestamps.
- **Task**: `title`, `description`, `relatedCustomer`, `relatedLead`, `assignedTo`, `createdBy`, `dueDate`, `priority`, `status`, `completedAt`, timestamps.
- **Activity**: `type` (`call | email | meeting | note`), `subject`, `description`, `customer`, `lead`, `createdBy`, `activityDate`, timestamps.
- **Notification**: `user`, `title`, `message`, `type`, `relatedEntityType`, `relatedEntityId`, `isRead`, timestamps.

---

## 9. API Endpoint Documentation
Base URL: `http://localhost:5000/api`

| Module | Endpoints | Auth / Roles |
| --- | --- | --- |
| **Health** | `GET /health` | Public |
| **Auth** | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PUT /auth/profile`, `PUT /auth/password` | Register/Login public; others protected |
| **Customers** | `POST /customers`, `GET /customers`, `GET /customers/:id`, `PUT /customers/:id`, `DELETE /customers/:id` | Protected + record ownership |
| **Leads** | `POST /leads`, `GET /leads`, `GET /leads/:id`, `PUT /leads/:id`, `PATCH /leads/:id/status`, `POST /leads/:id/convert`, `DELETE /leads/:id` | Protected + record ownership |
| **Deals** | `POST /deals`, `GET /deals`, `GET /deals/:id`, `PUT /deals/:id`, `PATCH /deals/:id/stage`, `DELETE /deals/:id` | Protected + record ownership |
| **Tasks** | `POST /tasks`, `GET /tasks`, `GET /tasks/:id`, `PUT /tasks/:id`, `PATCH /tasks/:id/status`, `DELETE /tasks/:id` | Protected + record ownership |
| **Activities** | `POST /activities`, `GET /activities`, `GET /activities/:id`, `DELETE /activities/:id` | Protected + record ownership |
| **Dashboard** | `GET /dashboard/stats`, `GET /dashboard/revenue`, `GET /dashboard/leads`, `GET /dashboard/customers` | Protected (role-scoped) |
| **Reports** | `GET /reports/sales`, `GET /reports/leads`, `GET /reports/employees` | Protected (role-scoped, date filters) |
| **Team** | `GET /users`, `GET /users/:id`, `POST /users`, `PATCH /users/:id/status`, `PATCH /users/:id/role` | `GET`/`status`: Admin & Manager; `POST`/`role`: Admin |
| **Notifications** | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` | Protected (own notifications) |

All responses follow:
```json
{ "success": true, "message": "...", "data": {} }
```
and for errors:
```json
{ "success": false, "message": "Meaningful error description" }
```

---

## 10. Environment Setup
Copy `.env.example` to `.env` in both `backend/` and `frontend/`.

### `backend/.env.example`
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
COOKIE_SECURE=false
DEMO_ADMIN_EMAIL=admin@clientflow.local
DEMO_ADMIN_PASSWORD=replace_with_demo_password
DEMO_MANAGER_EMAIL=manager@clientflow.local
DEMO_MANAGER_PASSWORD=replace_with_demo_password
DEMO_SALES1_EMAIL=alex@clientflow.local
DEMO_SALES1_PASSWORD=replace_with_demo_password
DEMO_SALES2_EMAIL=maya@clientflow.local
DEMO_SALES2_PASSWORD=replace_with_demo_password
```

### `frontend/.env.example`
```env
VITE_API_URL=http://localhost:5000/api
```

---

## 11. MongoDB Atlas Configuration
1. Create a free M0 cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user with read/write permissions.
3. Configure Network Access (allow your IP or `0.0.0.0/0` for Render deployment).
4. Copy the SRV connection string (`mongodb+srv://<user>:<password>@<cluster>.mongodb.net/clientflow?retryWrites=true&w=majority`) into `backend/.env` as `MONGODB_URI`.

---

## 12. Backend Installation
```bash
cd backend
npm install
```

---

## 13. Frontend Installation
```bash
cd frontend
npm install
```

---

## 14. How to Run Both Servers
Open **two separate terminals** from the `ClientFlow/` root directory:

**Terminal 1 – Backend API (`http://localhost:5000`)**
```bash
cd backend
npm run dev
```

**Terminal 2 – Frontend App (`http://localhost:5173`)**
```bash
cd frontend
npm run dev
```

---

## 15. Demo Account Setup
Seed sample data (one Admin, one Manager, two Sales Employees, plus sample customers, leads, deals, tasks, and activities):
1. Set `DEMO_*_EMAIL` and `DEMO_*_PASSWORD` in `backend/.env`.
2. Run:
   ```bash
   cd backend
   npm run seed
   ```
The seed script is idempotent—running it multiple times will not create duplicate records, and it refuses to run in `NODE_ENV=production` unless `ALLOW_DEMO_SEED=true` is explicitly set.

---

## 16. Testing Instructions
### Automated Backend Integration Tests
Run the Supertest + `node:test` integration suite (tests auth cookies, expired JWTs, RBAC, cross-user access rejection, CRUD, atomic lead conversion, revenue calculation, reports, and notifications against an isolated `clientflow_test` database):
```bash
cd backend
npm test
```

### Frontend Lint & Production Build
```bash
cd frontend
npm run lint
npm run build
```

### Postman Manual Testing
Import `backend/postman/ClientFlow_CRM.postman_collection.json` into Postman, run **Auth -> Login**, and Postman's cookie jar will automatically send the `HttpOnly` cookie on subsequent requests.

---

## 17. Deployment Instructions (Vercel + Render + MongoDB Atlas)
### Backend on Render (`render.yaml` included)
1. Push the repository to GitHub and create a new **Web Service** on Render using `backend/` as the root directory (`Build Command: npm install`, `Start Command: npm start`).
2. Set environment variables in Render:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your-atlas-uri>`
   - `JWT_SECRET=<strong-random-64-char-secret>`
   - `JWT_EXPIRES_IN=1d`
   - `CLIENT_URL=https://your-vercel-app.vercel.app`
   - `COOKIE_SECURE=true`

### Frontend on Vercel (`frontend/vercel.json` included)
1. Import the repository in Vercel with **Root Directory** set to `frontend`.
2. Set environment variable:
   - `VITE_API_URL=https://your-render-backend.onrender.com/api`
3. Deploy. `frontend/vercel.json` handles React Router SPA rewrites.

> **Production Cookie & CORS Note:** Cross-origin `HttpOnly` cookies between Vercel and Render require `COOKIE_SECURE=true` (sets `secure: true` and `sameSite: 'none'` in `backend/utils/tokenUtils.js`) and `CLIENT_URL` set to your exact HTTPS Vercel origin (no trailing slash, no wildcard `*`).

---

## 18. Screenshots Section
Add application screenshots after deploying or running locally:
- `docs/screenshots/dashboard.png` – Executive KPI & Recharts Dashboard
- `docs/screenshots/deals-kanban.png` – 6-Stage Sales Deal Kanban Pipeline
- `docs/screenshots/leads.png` – Lead Funnel & One-Click Conversion
- `docs/screenshots/reports.png` – Date-Filtered Reports & CSV Export

---

## 19. Future Enhancements
- Real-time notifications and collaborative pipeline updates via Socket.IO.
- Automated email/calendar synchronization (SMTP / Google Workspace / Microsoft 365).
- Password reset token workflow via transactional email.
- Custom fields and audit logs export for enterprise compliance.
#   C l i e n t F l o w  
 