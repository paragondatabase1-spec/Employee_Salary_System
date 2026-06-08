// ===================================
// Auth Routes
// ===================================

const router = require('express').Router();
const { body } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');
const authCtrl = require('../controllers/authController');

// POST /api/auth/register
router.post(
  '/register',
  [
    body('username')
      .trim().notEmpty().withMessage('Username is required.')
      .isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters.')
      .matches(/^[a-zA-Z0-9_]+$/).withMessage('Username can only contain letters, numbers, and underscores.'),
    body('password')
      .notEmpty().withMessage('Password is required.')
      .isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
    body('full_name')
      .trim().notEmpty().withMessage('Full name is required.')
      .isLength({ max: 100 }).withMessage('Full name must be under 100 characters.'),
    body('role').optional().isIn(['user', 'admin']).withMessage('Role must be user or admin.'),
  ],
  validateRequest,
  authCtrl.register
);

// POST /api/auth/login
router.post(
  '/login',
  [
    body('username').trim().notEmpty().withMessage('Username is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validateRequest,
  authCtrl.login
);

// POST /api/auth/logout (requires auth)
router.post('/logout', authenticate, authCtrl.logout);

// GET /api/auth/me (requires auth)
router.get('/me', authenticate, authCtrl.me);

// PUT /api/auth/change-password (requires auth)
router.put(
  '/change-password',
  authenticate,
  [
    body('current_password').notEmpty().withMessage('Current password is required.'),
    body('new_password')
      .notEmpty().withMessage('New password is required.')
      .isLength({ min: 6 }).withMessage('New password must be at least 6 characters.'),
  ],
  validateRequest,
  authCtrl.changePassword
);

module.exports = router;
