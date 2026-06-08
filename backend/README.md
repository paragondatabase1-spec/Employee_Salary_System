# EMS Backend API

> **Employee Management System — Node.js/Express REST API with Supabase (PostgreSQL) Backend**

## 🏗 Architecture

```
backend/
├── server.js              # Main entry point
├── .env                   # Environment variables (not committed to git)
├── config/
│   └── supabase.js        # Supabase client initialization
├── controllers/
│   ├── authController.js  # Registration, login, JWT issuance
│   ├── employeeController.js  # Employee CRUD operations
│   ├── payrollController.js   # Payroll records + calculation engine
│   ├── reportsController.js   # Aggregated reports & audit log
│   └── usersController.js     # Admin user management
├── middleware/
│   ├── auth.js            # JWT validation, session check, role guard
│   ├── errorHandler.js    # Centralized error handling
│   └── validate.js        # express-validator response formatter
└── routes/
    ├── auth.js            # /api/auth/*
    ├── employees.js       # /api/employees/*
    ├── payroll.js         # /api/payroll/*
    ├── reports.js         # /api/reports/*
    └── users.js           # /api/users/* (admin only)
```

## 🚀 Quick Start

```bash
cd backend
npm install
npm run dev       # development (with nodemon)
npm start         # production
```

Server starts at: `http://localhost:3000`

## 📡 API Endpoints

### Health
```
GET  /health
GET  /api
```

### Auth
```
POST   /api/auth/register        — Create new account
POST   /api/auth/login           — Login, receive JWT
POST   /api/auth/logout          — Invalidate session (🔒 auth)
GET    /api/auth/me              — Get current user profile (🔒 auth)
PUT    /api/auth/change-password — Change password (🔒 auth)
```

### Employees
```
GET    /api/employees            — List employees (search, filter)
GET    /api/employees/departments— Distinct department list
GET    /api/employees/:id        — Get single employee
POST   /api/employees            — Create employee (🔒 auth)
PUT    /api/employees/:id        — Update employee (🔒 auth)
DELETE /api/employees/:id        — Soft-delete employee (🔒 auth)
```

### Payroll
```
GET    /api/payroll/months       — List months with data (🔒 auth)
GET    /api/payroll/summary      — Monthly aggregated summary (🔒 auth)
POST   /api/payroll/calculate    — Stateless calculation (🔒 auth)
GET    /api/payroll/:month_key   — All records for a month (🔒 auth)
POST   /api/payroll/:month_key   — Upsert record (🔒 auth)
POST   /api/payroll/:month_key/bulk — Bulk upsert (🔒 auth)
DELETE /api/payroll/:month_key/:employee_id — Delete record (🔒 auth)
GET    /api/payroll/employee/:id — Employee payroll history (🔒 auth)
```

### Reports
```
GET    /api/reports/payroll-summary          — Monthly overview (🔒 auth)
GET    /api/reports/employee-ytd/:id         — Year-to-date totals (🔒 auth)
GET    /api/reports/department-summary/:month — Dept breakdown (🔒 auth)
GET    /api/reports/audit-log               — Audit trail (🔒 admin)
```

### Users (Admin Only)
```
GET    /api/users                — List all users (🔒 admin)
GET    /api/users/:id            — Get user (🔒 admin)
POST   /api/users                — Create user (🔒 admin)
PUT    /api/users/:id            — Update user (🔒 admin)
DELETE /api/users/:id            — Deactivate user (🔒 admin)
```

## 🔐 Authentication

All protected routes require the header:
```
Authorization: Bearer <JWT_TOKEN>
```

Tokens expire after **8 hours**. On expiry, the frontend automatically redirects to the login page.

## 🗄 Database (Supabase / PostgreSQL)

| Table           | Description                       |
|-----------------|-----------------------------------|
| `users`         | User accounts & roles             |
| `sessions`      | Active JWT sessions (revocable)   |
| `employees`     | Employee master records           |
| `payroll_records` | Monthly salary records per employee |
| `audit_logs`    | All data changes with before/after |

**Views:**
- `payroll_summary` — Aggregated monthly payroll data

## ⚙ Environment Variables

| Variable                | Required | Description                        |
|-------------------------|----------|------------------------------------|
| `SUPABASE_URL`          | ✅        | Your Supabase project URL          |
| `SUPABASE_ANON_KEY`     | ✅        | Public anon API key                |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅   | Service role key (bypasses RLS)    |
| `JWT_SECRET`            | ✅        | Secret for signing JWTs            |
| `JWT_EXPIRES_IN`        | ❌        | Token expiry (default: `8h`)       |
| `PORT`                  | ❌        | Server port (default: `3000`)      |
| `CORS_ORIGINS`          | ❌        | Comma-separated allowed origins    |

## 🛡 Security Features

- **bcrypt** password hashing (12 rounds)
- **JWT** with server-side session validation
- **Rate limiting** — 200/15min global, 20/15min for auth routes
- **CORS** with whitelist
- **Helmet** for secure HTTP headers
- **Input validation** via express-validator on all routes
- **Audit logging** for all data mutations
- **Soft-delete** (deactivation) instead of hard deletes
- **Role-based access control** (`admin` vs `user`)
