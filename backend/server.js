// ===================================
// EMS Backend - Main Server Entry Point
// ===================================

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

// ── Initialize App ───────────────────────────────────────────────
const app = express();
const PORT = process.env.PORT || 3000;

// ── Security Middleware ──────────────────────────────────────────
app.use(helmet());

// CORS configuration
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:8000')
  .split(',')
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g., curl, Postman, mobile apps)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS policy blocked origin: ${origin}`));
      }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

// Global rate limiter — 200 requests per 15 min per IP
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many requests. Please try again later.' },
});

// Strict rate limiter for auth routes — 20 attempts per 15 min
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many login attempts. Please try again later.' },
  skipSuccessfulRequests: true,
});

app.use(globalLimiter);

// ── Logging ──────────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// ── Body Parsing ─────────────────────────────────────────────────
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// ── Health Check ─────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'healthy',
    service: 'EMS Backend API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// ── API Routes ───────────────────────────────────────────────────
app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/employees', require('./routes/employees'));
app.use('/api/payroll', require('./routes/payroll'));
app.use('/api/users', require('./routes/users'));
app.use('/api/reports', require('./routes/reports'));

// ── API Root ─────────────────────────────────────────────────────
app.get('/api', (req, res) => {
  res.json({
    success: true,
    message: 'EMS REST API v1.0',
    endpoints: {
      health:    'GET  /health',
      auth: {
        register:       'POST   /api/auth/register',
        login:          'POST   /api/auth/login',
        logout:         'POST   /api/auth/logout',
        me:             'GET    /api/auth/me',
        changePassword: 'PUT    /api/auth/change-password',
      },
      employees: {
        list:            'GET    /api/employees',
        get:             'GET    /api/employees/:id',
        create:          'POST   /api/employees',
        update:          'PUT    /api/employees/:id',
        delete:          'DELETE /api/employees/:id',
        departments:     'GET    /api/employees/departments',
      },
      payroll: {
        months:     'GET    /api/payroll/months',
        summary:    'GET    /api/payroll/summary',
        calculate:  'POST   /api/payroll/calculate',
        byMonth:    'GET    /api/payroll/:month_key',
        byEmployee: 'GET    /api/payroll/employee/:employee_id',
        upsert:     'POST   /api/payroll/:month_key',
        bulkUpsert: 'POST   /api/payroll/:month_key/bulk',
        delete:     'DELETE /api/payroll/:month_key/:employee_id',
      },
      users: {
        list:   'GET    /api/users  [admin]',
        get:    'GET    /api/users/:id  [admin]',
        create: 'POST   /api/users  [admin]',
        update: 'PUT    /api/users/:id  [admin]',
        delete: 'DELETE /api/users/:id  [admin]',
      },
      reports: {
        payrollSummary:    'GET /api/reports/payroll-summary',
        employeeYTD:       'GET /api/reports/employee-ytd/:employee_id',
        departmentSummary: 'GET /api/reports/department-summary/:month_key',
        auditLog:          'GET /api/reports/audit-log  [admin]',
      },
    },
  });
});

// ── 404 + Error Handlers ─────────────────────────────────────────
app.use(notFoundHandler);
app.use(errorHandler);

// ── Start Server ─────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log('');
  console.log('╔════════════════════════════════════════╗');
  console.log('║       EMS Backend API Server           ║');
  console.log(`║   Running on http://localhost:${PORT}     ║`);
  console.log(`║   Environment: ${(process.env.NODE_ENV || 'development').padEnd(22)}║`);
  console.log('╚════════════════════════════════════════╝');
  console.log('');
  console.log('  API Root:  http://localhost:' + PORT + '/api');
  console.log('  Health:    http://localhost:' + PORT + '/health');
  console.log('');
});

module.exports = app;
