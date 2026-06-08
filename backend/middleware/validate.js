// ===================================
// Validation Middleware (express-validator)
// ===================================

const { validationResult } = require('express-validator');

/**
 * Run after express-validator chains.
 * Returns 422 if there are validation errors.
 */
function validateRequest(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      error: 'Validation failed',
      details: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
}

module.exports = { validateRequest };
