// ===================================
// Employee Routes
// ===================================

const router = require('express').Router();
const { body, param } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');
const empCtrl = require('../controllers/employeeController');

// All routes require authentication
router.use(authenticate);

// GET /api/employees/departments — must come before /:id to avoid conflict
router.get('/departments', empCtrl.getDepartments);

// GET /api/employees
router.get('/', empCtrl.getAll);

// GET /api/employees/:id
router.get(
  '/:id',
  [param('id').isUUID().withMessage('Invalid employee ID format.')],
  validateRequest,
  empCtrl.getById
);

// POST /api/employees
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Employee name is required.').isLength({ max: 200 }),
    body('employee_code').optional().trim().isLength({ max: 50 }),
    body('department').optional().trim().isLength({ max: 100 }),
    body('designation').optional().trim().isLength({ max: 100 }),
    body('date_of_joining').optional().isISO8601().withMessage('Invalid date format. Use YYYY-MM-DD.'),
    body('email').optional().isEmail().withMessage('Invalid email address.'),
    body('phone').optional().trim().isLength({ max: 20 }),
  ],
  validateRequest,
  empCtrl.create
);

// PUT /api/employees/:id
router.put(
  '/:id',
  [
    param('id').isUUID().withMessage('Invalid employee ID format.'),
    body('name').optional().trim().notEmpty().withMessage('Name cannot be blank.'),
    body('email').optional().isEmail().withMessage('Invalid email address.'),
    body('date_of_joining').optional().isISO8601().withMessage('Invalid date format.'),
    body('is_active').optional().isBoolean().withMessage('is_active must be boolean.'),
  ],
  validateRequest,
  empCtrl.update
);

// DELETE /api/employees/:id
router.delete(
  '/:id',
  [param('id').isUUID().withMessage('Invalid employee ID format.')],
  validateRequest,
  empCtrl.remove
);

module.exports = router;
