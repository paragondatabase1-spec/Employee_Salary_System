// ===================================
// Payroll Routes
// ===================================

const router = require('express').Router();
const { body, param } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');
const payrollCtrl = require('../controllers/payrollController');

// All routes require authentication
router.use(authenticate);

// GET /api/payroll/months — list months with data
router.get('/months', payrollCtrl.getMonths);

// GET /api/payroll/summary — aggregated monthly overview
router.get('/summary', payrollCtrl.getSummary);

// POST /api/payroll/calculate — stateless calculation (no DB)
router.post('/calculate', payrollCtrl.calculate);

// GET /api/payroll/employee/:employee_id — history for one employee
router.get(
  '/employee/:employee_id',
  [param('employee_id').isUUID().withMessage('Invalid employee ID.')],
  validateRequest,
  payrollCtrl.getByEmployee
);

// GET /api/payroll/:month_key — get all records for a month
router.get(
  '/:month_key',
  [param('month_key').matches(/^\d{4}-\d{2}$/).withMessage('Month key must be YYYY-MM.')],
  validateRequest,
  payrollCtrl.getByMonth
);

// POST /api/payroll/:month_key — upsert single record
router.post(
  '/:month_key',
  [
    param('month_key').matches(/^\d{4}-\d{2}$/).withMessage('Month key must be YYYY-MM.'),
    body('employee_id').isUUID().withMessage('Valid employee_id UUID is required.'),
    body('total_days').optional().isFloat({ min: 0 }).withMessage('total_days must be a non-negative number.'),
    body('actual_absent').optional().isFloat({ min: 0 }).withMessage('actual_absent must be a non-negative number.'),
    body('daily_wage').optional().isFloat({ min: 0 }).withMessage('daily_wage must be a non-negative number.'),
    body('basic_pay').optional().isFloat({ min: 0 }).withMessage('basic_pay must be a non-negative number.'),
  ],
  validateRequest,
  payrollCtrl.upsert
);

// POST /api/payroll/:month_key/bulk — bulk upsert
router.post(
  '/:month_key/bulk',
  [
    param('month_key').matches(/^\d{4}-\d{2}$/).withMessage('Month key must be YYYY-MM.'),
    body('records').isArray({ min: 1 }).withMessage('records must be a non-empty array.'),
  ],
  validateRequest,
  payrollCtrl.bulkUpsert
);

// DELETE /api/payroll/:month_key/:employee_id
router.delete(
  '/:month_key/:employee_id',
  [
    param('month_key').matches(/^\d{4}-\d{2}$/).withMessage('Month key must be YYYY-MM.'),
    param('employee_id').isUUID().withMessage('Invalid employee ID.'),
  ],
  validateRequest,
  payrollCtrl.remove
);

module.exports = router;
