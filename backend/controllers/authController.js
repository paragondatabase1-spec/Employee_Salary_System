// ===================================
// Authentication Controller
// ===================================

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { supabaseAdmin } = require('../config/supabase');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * POST /api/auth/register
 * Register a new user
 */
const register = asyncHandler(async (req, res) => {
  const { username, password, full_name, role = 'user' } = req.body;

  // Check if username already exists
  const { data: existing } = await supabaseAdmin
    .from('users')
    .select('id')
    .eq('username', username.toLowerCase().trim())
    .single();

  if (existing) {
    return res.status(409).json({
      success: false,
      error: 'Username already exists. Please choose a different username.',
    });
  }

  // Hash the password with bcrypt
  const saltRounds = 12;
  const password_hash = await bcrypt.hash(password, saltRounds);

  // Insert user into database
  const { data: user, error } = await supabaseAdmin
    .from('users')
    .insert({
      username: username.toLowerCase().trim(),
      full_name: full_name.trim(),
      password_hash,
      role: role === 'admin' ? 'admin' : 'user', // Prevent unauthorized admin creation
    })
    .select('id, username, full_name, role, created_at')
    .single();

  if (error) throw error;

  // Log action
  await logAudit(user.id, 'REGISTER', 'users', user.id, null, { username: user.username });

  res.status(201).json({
    success: true,
    message: 'Account created successfully. Please log in.',
    data: { id: user.id, username: user.username, full_name: user.full_name, role: user.role },
  });
});

/**
 * POST /api/auth/login
 * Authenticate user and return JWT
 */
const login = asyncHandler(async (req, res) => {
  const { username, password } = req.body;

  // Find user by username
  const { data: user, error: fetchError } = await supabaseAdmin
    .from('users')
    .select('id, username, full_name, role, password_hash, is_active')
    .eq('username', username.toLowerCase().trim())
    .single();

  if (fetchError || !user) {
    return res.status(401).json({
      success: false,
      error: 'Invalid username or password.',
    });
  }

  if (!user.is_active) {
    return res.status(403).json({
      success: false,
      error: 'Account has been deactivated. Please contact the administrator.',
    });
  }

  // Verify password
  const passwordMatch = await bcrypt.compare(password, user.password_hash);
  if (!passwordMatch) {
    return res.status(401).json({
      success: false,
      error: 'Invalid username or password.',
    });
  }

  // Generate JWT token
  const expiresIn = process.env.JWT_EXPIRES_IN || '8h';
  const token = jwt.sign(
    { userId: user.id, username: user.username, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn }
  );

  // Calculate expiry date
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + 8); // 8 hours

  // Persist session in database
  await supabaseAdmin.from('sessions').insert({
    user_id: user.id,
    token,
    expires_at: expiresAt.toISOString(),
  });

  // Log action
  await logAudit(user.id, 'LOGIN', 'users', user.id, null, { username: user.username });

  res.json({
    success: true,
    message: 'Login successful.',
    data: {
      token,
      expiresIn,
      user: {
        id: user.id,
        username: user.username,
        full_name: user.full_name,
        role: user.role,
      },
    },
  });
});

/**
 * POST /api/auth/logout
 * Invalidate current session token
 */
const logout = asyncHandler(async (req, res) => {
  const token = req.sessionToken;

  await supabaseAdmin.from('sessions').delete().eq('token', token);

  await logAudit(req.user.id, 'LOGOUT', 'users', req.user.id, null, {
    username: req.user.username,
  });

  res.json({ success: true, message: 'Logged out successfully.' });
});

/**
 * GET /api/auth/me
 * Get current authenticated user profile
 */
const me = asyncHandler(async (req, res) => {
  const { data: user, error } = await supabaseAdmin
    .from('users')
    .select('id, username, full_name, role, is_active, created_at, updated_at')
    .eq('id', req.user.id)
    .single();

  if (error) throw error;

  res.json({ success: true, data: user });
});

/**
 * PUT /api/auth/change-password
 * Change current user's password
 */
const changePassword = asyncHandler(async (req, res) => {
  const { current_password, new_password } = req.body;

  // Get current hash
  const { data: user } = await supabaseAdmin
    .from('users')
    .select('password_hash')
    .eq('id', req.user.id)
    .single();

  const valid = await bcrypt.compare(current_password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ success: false, error: 'Current password is incorrect.' });
  }

  const newHash = await bcrypt.hash(new_password, 12);

  const { error } = await supabaseAdmin
    .from('users')
    .update({ password_hash: newHash })
    .eq('id', req.user.id);

  if (error) throw error;

  // Invalidate all sessions
  await supabaseAdmin.from('sessions').delete().eq('user_id', req.user.id);

  await logAudit(req.user.id, 'CHANGE_PASSWORD', 'users', req.user.id, null, null);

  res.json({ success: true, message: 'Password changed successfully. Please log in again.' });
});

// ── Utility: Write to audit log ──────────────────────────────────
async function logAudit(userId, action, entityType, entityId, oldValues, newValues) {
  try {
    await supabaseAdmin.from('audit_logs').insert({
      user_id: userId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      old_values: oldValues,
      new_values: newValues,
    });
  } catch (err) {
    console.warn('[Audit] Failed to write audit log:', err.message);
  }
}

module.exports = { register, login, logout, me, changePassword };
