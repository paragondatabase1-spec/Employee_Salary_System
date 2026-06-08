// ===================================
// Users Controller (Admin Only)
// ===================================

const bcrypt = require('bcryptjs');
const { supabaseAdmin } = require('../config/supabase');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * GET /api/users
 * List all users (admin only)
 */
const getAll = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('users')
    .select('id, username, full_name, role, is_active, created_at, updated_at')
    .order('created_at', { ascending: false });

  if (error) throw error;

  res.json({ success: true, data });
});

/**
 * GET /api/users/:id
 * Get a specific user by ID (admin only)
 */
const getById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { data, error } = await supabaseAdmin
    .from('users')
    .select('id, username, full_name, role, is_active, created_at, updated_at')
    .eq('id', id)
    .single();

  if (error || !data) {
    return res.status(404).json({ success: false, error: 'User not found.' });
  }

  res.json({ success: true, data });
});

/**
 * POST /api/users
 * Create a new user (admin only)
 */
const create = asyncHandler(async (req, res) => {
  const { username, password, full_name, role = 'user' } = req.body;

  const { data: existing } = await supabaseAdmin
    .from('users')
    .select('id')
    .eq('username', username.toLowerCase().trim())
    .single();

  if (existing) {
    return res.status(409).json({ success: false, error: 'Username already exists.' });
  }

  const password_hash = await bcrypt.hash(password, 12);

  const { data, error } = await supabaseAdmin
    .from('users')
    .insert({ username: username.toLowerCase().trim(), full_name, password_hash, role })
    .select('id, username, full_name, role, is_active, created_at')
    .single();

  if (error) throw error;

  res.status(201).json({ success: true, message: 'User created successfully.', data });
});

/**
 * PUT /api/users/:id
 * Update user details (admin only)
 */
const update = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { full_name, role, is_active, password } = req.body;

  const updates = {};
  if (full_name !== undefined) updates.full_name = full_name.trim();
  if (role !== undefined)      updates.role = role;
  if (is_active !== undefined) updates.is_active = is_active;
  if (password) updates.password_hash = await bcrypt.hash(password, 12);

  const { data, error } = await supabaseAdmin
    .from('users')
    .update(updates)
    .eq('id', id)
    .select('id, username, full_name, role, is_active, updated_at')
    .single();

  if (error) throw error;

  res.json({ success: true, message: 'User updated.', data });
});

/**
 * DELETE /api/users/:id
 * Deactivate a user (admin only, cannot delete self)
 */
const remove = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (id === req.user.id) {
    return res.status(400).json({ success: false, error: 'Cannot deactivate your own account.' });
  }

  const { error } = await supabaseAdmin
    .from('users')
    .update({ is_active: false })
    .eq('id', id);

  if (error) throw error;

  // Revoke all active sessions for that user
  await supabaseAdmin.from('sessions').delete().eq('user_id', id);

  res.json({ success: true, message: 'User deactivated and sessions revoked.' });
});

module.exports = { getAll, getById, create, update, remove };
