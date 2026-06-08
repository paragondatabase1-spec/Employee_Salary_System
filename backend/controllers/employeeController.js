// ===================================
// Employee Controller
// ===================================

const { supabaseAdmin } = require('../config/supabase');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * GET /api/employees
 * List all active employees (with optional search, pagination)
 */
const getAll = asyncHandler(async (req, res) => {
  const { search, department, is_active = 'true', limit = 100, offset = 0 } = req.query;

  let query = supabaseAdmin
    .from('employees')
    .select('*', { count: 'exact' })
    .order('name', { ascending: true })
    .range(Number(offset), Number(offset) + Number(limit) - 1);

  if (is_active !== 'all') {
    query = query.eq('is_active', is_active === 'true');
  }

  if (search) {
    query = query.or(`name.ilike.%${search}%,employee_code.ilike.%${search}%,department.ilike.%${search}%`);
  }

  if (department) {
    query = query.eq('department', department);
  }

  const { data, error, count } = await query;
  if (error) throw error;

  res.json({
    success: true,
    data,
    meta: { total: count, limit: Number(limit), offset: Number(offset) },
  });
});

/**
 * GET /api/employees/:id
 * Get single employee by ID
 */
const getById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { data, error } = await supabaseAdmin
    .from('employees')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) {
    return res.status(404).json({ success: false, error: 'Employee not found.' });
  }

  res.json({ success: true, data });
});

/**
 * POST /api/employees
 * Create a new employee
 */
const create = asyncHandler(async (req, res) => {
  const {
    name, employee_code, department, designation, date_of_joining,
    bank_account, pf_number, esi_number, pan_number, aadhar_number,
    phone, email, address,
  } = req.body;

  const { data, error } = await supabaseAdmin
    .from('employees')
    .insert({
      name: name.trim(),
      employee_code: employee_code?.trim() || null,
      department: department?.trim() || null,
      designation: designation?.trim() || null,
      date_of_joining: date_of_joining || null,
      bank_account: bank_account?.trim() || null,
      pf_number: pf_number?.trim() || null,
      esi_number: esi_number?.trim() || null,
      pan_number: pan_number?.trim() || null,
      aadhar_number: aadhar_number?.trim() || null,
      phone: phone?.trim() || null,
      email: email?.trim() || null,
      address: address?.trim() || null,
    })
    .select()
    .single();

  if (error) throw error;

  await logAudit(req.user.id, 'CREATE_EMPLOYEE', 'employees', data.id, null, data);

  res.status(201).json({ success: true, message: 'Employee created successfully.', data });
});

/**
 * PUT /api/employees/:id
 * Update an existing employee
 */
const update = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // First get old record for audit
  const { data: old, error: fetchError } = await supabaseAdmin
    .from('employees')
    .select('*')
    .eq('id', id)
    .single();

  if (fetchError || !old) {
    return res.status(404).json({ success: false, error: 'Employee not found.' });
  }

  const allowed = [
    'name', 'employee_code', 'department', 'designation', 'date_of_joining',
    'bank_account', 'pf_number', 'esi_number', 'pan_number', 'aadhar_number',
    'phone', 'email', 'address', 'is_active',
  ];

  const updates = {};
  allowed.forEach((key) => {
    if (req.body[key] !== undefined) {
      updates[key] = typeof req.body[key] === 'string' ? req.body[key].trim() : req.body[key];
    }
  });

  const { data, error } = await supabaseAdmin
    .from('employees')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;

  await logAudit(req.user.id, 'UPDATE_EMPLOYEE', 'employees', id, old, data);

  res.json({ success: true, message: 'Employee updated successfully.', data });
});

/**
 * DELETE /api/employees/:id
 * Soft-delete (deactivate) an employee
 */
const remove = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { data: old } = await supabaseAdmin
    .from('employees')
    .select('id, name')
    .eq('id', id)
    .single();

  if (!old) {
    return res.status(404).json({ success: false, error: 'Employee not found.' });
  }

  const { error } = await supabaseAdmin
    .from('employees')
    .update({ is_active: false })
    .eq('id', id);

  if (error) throw error;

  await logAudit(req.user.id, 'DELETE_EMPLOYEE', 'employees', id, old, null);

  res.json({ success: true, message: `Employee "${old.name}" has been deactivated.` });
});

/**
 * GET /api/employees/departments
 * Get distinct department list
 */
const getDepartments = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('employees')
    .select('department')
    .eq('is_active', true)
    .not('department', 'is', null);

  if (error) throw error;

  const departments = [...new Set(data.map((e) => e.department))].sort();
  res.json({ success: true, data: departments });
});

// ── Utility ─────────────────────────────────────────────────────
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

module.exports = { getAll, getById, create, update, remove, getDepartments };
