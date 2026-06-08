// ===================================
// User Management Routes (Admin only)
// ===================================

const router = require('express').Router();
const { body, param } = require('express-validator');
const { authenticate, requireRole } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');
const usersCtrl = require('../controllers/usersController');

// All routes require authentication + admin role
router.use(authenticate, requireRole('admin'));

// GET /api/users
router.get('/', usersCtrl.getAll);

// GET /api/users/:id
router.get(
  '/:id',
  [param('id').isUUID().withMessage('Invalid user ID.')],
  validateRequest,
  usersCtrl.getById
);

// POST /api/users
router.post(
  '/',
  [
    body('username').trim().notEmpty().withMessage('Username is required.').isLength({ min: 3, max: 30 }),
    body('password').notEmpty().withMessage('Password is required.').isLength({ min: 6 }),
    body('full_name').trim().notEmpty().withMessage('Full name is required.'),
    body('role').optional().isIn(['user', 'admin']).withMessage('Role must be user or admin.'),
  ],
  validateRequest,
  usersCtrl.create
);

// PUT /api/users/:id
router.put(
  '/:id',
  [
    param('id').isUUID().withMessage('Invalid user ID.'),
    body('full_name').optional().trim().notEmpty(),
    body('role').optional().isIn(['user', 'admin']),
    body('is_active').optional().isBoolean(),
    body('password').optional().isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
  ],
  validateRequest,
  usersCtrl.update
);

// DELETE /api/users/:id
router.delete(
  '/:id',
  [param('id').isUUID().withMessage('Invalid user ID.')],
  validateRequest,
  usersCtrl.remove
);

module.exports = router;
