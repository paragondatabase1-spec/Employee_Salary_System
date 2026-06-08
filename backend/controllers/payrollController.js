// ===================================
// Payroll Controller
// ===================================

const { supabaseAdmin } = require('../config/supabase');
const { asyncHandler } = require('../middleware/errorHandler');

// ── Payroll Calculation Engine ─────────────────────────────────
function calculatePayroll(data) {
  const totalDays         = parseFloat(data.total_days) || 0;
  const actualAbsent      = parseFloat(data.actual_absent) || 0;
  const ot                = parseFloat(data.ot) || 0;
  const dailyWage         = parseFloat(data.daily_wage) || 0;
  const basicPay          = parseFloat(data.basic_pay) || 0;
  const allowance         = parseFloat(data.allowance) || 0;
  const grossCash         = parseFloat(data.gross_cash) || 0;
  const upad              = parseFloat(data.upad) || 0;
  const loan              = parseFloat(data.loan) || 0;
  const totalLoan         = parseFloat(data.total_loan) || 0;
  const pfEmployee        = parseFloat(data.pf_employee) || 0;
  const esiEmployee       = parseFloat(data.esi_employee) || 0;
  const professionalTax   = parseFloat(data.professional_tax) || 0;

  const actualWorkingDays = parseFloat((totalDays - actualAbsent).toFixed(2));
  const otWages           = parseFloat((ot * dailyWage).toFixed(2));
  const grossPay          = parseFloat((basicPay + allowance + otWages).toFixed(2));
  const totalDeduction    = parseFloat((upad + loan + totalLoan + pfEmployee + esiEmployee + professionalTax).toFixed(2));
  const bankNetWages      = parseFloat((grossPay - totalDeduction).toFixed(2));
  const netCash           = parseFloat((grossCash - totalLoan).toFixed(2));

  return {
    actual_working_days: actualWorkingDays,
    ot_wages:            otWages,
    gross_pay:           grossPay,
    total_deduction:     totalDeduction,
    bank_net_wages:      bankNetWages,
    net_cash:            netCash,
  };
}

/**
 * GET /api/payroll/:month_key
 * Get all payroll records for a given month (YYYY-MM)
 */
const getByMonth = asyncHandler(async (req, res) => {
  const { month_key } = req.params;

  if (!/^\d{4}-\d{2}$/.test(month_key)) {
    return res.status(400).json({ success: false, error: 'Invalid month format. Use YYYY-MM.' });
  }

  const { data, error } = await supabaseAdmin
    .from('payroll_records')
    .select(`
      *,
      employees!inner (
        id, name, employee_code, department, designation, is_active
      )
    `)
    .eq('month_key', month_key)
    .order('employees(name)', { ascending: true });

  if (error) throw error;

  // Flatten employee details into payroll record for compatibility
  const records = data.map((r) => ({
    ...r,
    employee_name: r.employees.name,
    employee_code: r.employees.employee_code,
    department:    r.employees.department,
    designation:   r.employees.designation,
  }));

  res.json({ success: true, data: records, meta: { month_key, count: records.length } });
});

/**
 * GET /api/payroll/employee/:employee_id
 * Get all payroll records for a specific employee (across all months)
 */
const getByEmployee = asyncHandler(async (req, res) => {
  const { employee_id } = req.params;
  const { limit = 12 } = req.query;

  const { data, error } = await supabaseAdmin
    .from('payroll_records')
    .select('*')
    .eq('employee_id', employee_id)
    .order('month_key', { ascending: false })
    .limit(Number(limit));

  if (error) throw error;

  res.json({ success: true, data });
});

/**
 * POST /api/payroll/:month_key
 * Upsert (create or update) a payroll record for an employee for a given month
 */
const upsert = asyncHandler(async (req, res) => {
  const { month_key } = req.params;
  const { employee_id, ...fields } = req.body;

  if (!/^\d{4}-\d{2}$/.test(month_key)) {
    return res.status(400).json({ success: false, error: 'Invalid month format. Use YYYY-MM.' });
  }

  // Verify employee exists
  const { data: emp, error: empError } = await supabaseAdmin
    .from('employees')
    .select('id, name')
    .eq('id', employee_id)
    .single();

  if (empError || !emp) {
    return res.status(404).json({ success: false, error: 'Employee not found.' });
  }

  const [year, month] = month_key.split('-').map(Number);

  // Auto-compute calculated fields
  const calculated = calculatePayroll(fields);

  const record = {
    employee_id,
    month_key,
    year,
    month,
    total_days:        parseFloat(fields.total_days)        || 0,
    actual_absent:     parseFloat(fields.actual_absent)     || 0,
    bank_days:         parseFloat(fields.bank_days)         || 0,
    cash_days:         parseFloat(fields.cash_days)         || 0,
    ot:                parseFloat(fields.ot)                || 0,
    daily_wage:        parseFloat(fields.daily_wage)        || 0,
    basic_pay:         parseFloat(fields.basic_pay)         || 0,
    allowance:         parseFloat(fields.allowance)         || 0,
    gross_cash:        parseFloat(fields.gross_cash)        || 0,
    upad:              parseFloat(fields.upad)              || 0,
    loan:              parseFloat(fields.loan)              || 0,
    total_loan:        parseFloat(fields.total_loan)        || 0,
    pf_employee:       parseFloat(fields.pf_employee)       || 0,
    pf_owner:          parseFloat(fields.pf_owner)          || 0,
    esi_employee:      parseFloat(fields.esi_employee)      || 0,
    esi_owner:         parseFloat(fields.esi_owner)         || 0,
    professional_tax:  parseFloat(fields.professional_tax)  || 0,
    ...calculated,
  };

  const { data, error } = await supabaseAdmin
    .from('payroll_records')
    .upsert(record, { onConflict: 'employee_id,month_key' })
    .select()
    .single();

  if (error) throw error;

  await logAudit(req.user.id, 'UPSERT_PAYROLL', 'payroll_records', data.id, null, data);

  res.status(200).json({ success: true, message: 'Payroll record saved.', data });
});

/**
 * POST /api/payroll/:month_key/bulk
 * Bulk upsert multiple payroll records for a given month
 */
const bulkUpsert = asyncHandler(async (req, res) => {
  const { month_key } = req.params;
  const { records } = req.body;

  if (!/^\d{4}-\d{2}$/.test(month_key)) {
    return res.status(400).json({ success: false, error: 'Invalid month format. Use YYYY-MM.' });
  }

  if (!Array.isArray(records) || records.length === 0) {
    return res.status(400).json({ success: false, error: 'Records array is required.' });
  }

  const [year, month] = month_key.split('-').map(Number);

  const prepared = records.map((fields) => {
    const calculated = calculatePayroll(fields);
    return {
      employee_id:      fields.employee_id,
      month_key,
      year,
      month,
      total_days:       parseFloat(fields.total_days)       || 0,
      actual_absent:    parseFloat(fields.actual_absent)    || 0,
      bank_days:        parseFloat(fields.bank_days)        || 0,
      cash_days:        parseFloat(fields.cash_days)        || 0,
      ot:               parseFloat(fields.ot)               || 0,
      daily_wage:       parseFloat(fields.daily_wage)       || 0,
      basic_pay:        parseFloat(fields.basic_pay)        || 0,
      allowance:        parseFloat(fields.allowance)        || 0,
      gross_cash:       parseFloat(fields.gross_cash)       || 0,
      upad:             parseFloat(fields.upad)             || 0,
      loan:             parseFloat(fields.loan)             || 0,
      total_loan:       parseFloat(fields.total_loan)       || 0,
      pf_employee:      parseFloat(fields.pf_employee)      || 0,
      pf_owner:         parseFloat(fields.pf_owner)         || 0,
      esi_employee:     parseFloat(fields.esi_employee)     || 0,
      esi_owner:        parseFloat(fields.esi_owner)        || 0,
      professional_tax: parseFloat(fields.professional_tax) || 0,
      ...calculated,
    };
  });

  const { data, error } = await supabaseAdmin
    .from('payroll_records')
    .upsert(prepared, { onConflict: 'employee_id,month_key' })
    .select();

  if (error) throw error;

  res.json({
    success: true,
    message: `${data.length} payroll records saved for ${month_key}.`,
    data,
  });
});

/**
 * DELETE /api/payroll/:month_key/:employee_id
 * Delete a single payroll record
 */
const remove = asyncHandler(async (req, res) => {
  const { month_key, employee_id } = req.params;

  const { data: old } = await supabaseAdmin
    .from('payroll_records')
    .select('*')
    .eq('month_key', month_key)
    .eq('employee_id', employee_id)
    .single();

  if (!old) {
    return res.status(404).json({ success: false, error: 'Payroll record not found.' });
  }

  const { error } = await supabaseAdmin
    .from('payroll_records')
    .delete()
    .eq('month_key', month_key)
    .eq('employee_id', employee_id);

  if (error) throw error;

  await logAudit(req.user.id, 'DELETE_PAYROLL', 'payroll_records', old.id, old, null);

  res.json({ success: true, message: 'Payroll record deleted.' });
});

/**
 * GET /api/payroll/months
 * Get list of months that have payroll data (for navigation)
 */
const getMonths = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('payroll_records')
    .select('month_key')
    .order('month_key', { ascending: false });

  if (error) throw error;

  const months = [...new Set(data.map((r) => r.month_key))];
  res.json({ success: true, data: months });
});

/**
 * GET /api/payroll/summary
 * Get aggregated payroll summary per month (from view)
 */
const getSummary = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('payroll_summary')
    .select('*')
    .limit(24);

  if (error) throw error;

  res.json({ success: true, data });
});

/**
 * POST /api/payroll/calculate
 * Stateless calculation endpoint — returns computed values without saving
 */
const calculate = asyncHandler(async (req, res) => {
  const calculated = calculatePayroll(req.body);
  res.json({ success: true, data: calculated });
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

module.exports = { getByMonth, getByEmployee, upsert, bulkUpsert, remove, getMonths, getSummary, calculate };
