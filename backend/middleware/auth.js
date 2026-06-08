// ===================================
// Authentication Middleware
// ===================================

const jwt = require('jsonwebtoken');
const { supabaseAdmin } = require('../config/supabase');

/**
 * Verifies JWT token and injects user into req.user
 */
async function authenticate(req, res, next) {
  const authHeader = req.headers['authorization'];

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Access denied. No authorization token provided.',
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    // Verify JWT signature and expiry
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    // Also verify session exists in database (prevents usage of revoked tokens)
    const { data: session, error } = await supabaseAdmin
      .from('sessions')
      .select('id, user_id, expires_at')
      .eq('token', token)
      .gt('expires_at', new Date().toISOString())
      .single();

    if (error || !session) {
      return res.status(401).json({
        success: false,
        error: 'Session expired or invalidated. Please log in again.',
      });
    }

    // Fetch fresh user data
    const { data: user, error: userError } = await supabaseAdmin
      .from('users')
      .select('id, username, full_name, role, is_active')
      .eq('id', payload.userId)
      .single();

    if (userError || !user || !user.is_active) {
      return res.status(401).json({
        success: false,
        error: 'User account not found or deactivated.',
      });
    }

    req.user = user;
    req.sessionToken = token;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: 'Token expired. Please log in again.',
      });
    }
    return res.status(401).json({
      success: false,
      error: 'Invalid token.',
    });
  }
}

/**
 * Role-based access control middleware factory
 * @param {...string} roles - Allowed roles
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Not authenticated.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `Access denied. Required role: ${roles.join(' or ')}.`,
      });
    }
    next();
  };
}

module.exports = { authenticate, requireRole };
