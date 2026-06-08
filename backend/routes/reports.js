// ===================================
// Reports Routes
// ===================================

const router = require('express').Router();
const { param, query } = require('express-validator');
const { authenticate, requireRole } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');
const reportsCtrl = require('../controllers/reportsController');

router.use(authenticate);

// GET /api/reports/payroll-summary
router.get('/payroll-summary', reportsCtrl.payrollSummary);

// GET /api/reports/employee-ytd/:employee_id
router.get(
  '/employee-ytd/:employee_id',
  [
    param('employee_id').isUUID().withMessage('Invalid employee ID.'),
    query('year').optional().isInt({ min: 2000, max: 2100 }).withMessage('Year must be between 2000 and 2100.'),
  ],
  validateRequest,
  reportsCtrl.employeeYTD
);

// GET /api/reports/department-summary/:month_key
router.get(
  '/department-summary/:month_key',
  [param('month_key').matches(/^\d{4}-\d{2}$/).withMessage('Month key must be YYYY-MM.')],
  validateRequest,
  reportsCtrl.departmentSummary
);

// GET /api/reports/audit-log (admin only)
router.get('/audit-log', requireRole('admin'), reportsCtrl.auditLog);

module.exports = router;
