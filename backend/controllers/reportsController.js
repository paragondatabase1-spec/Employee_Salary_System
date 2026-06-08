// ===================================
// Reports Controller
// ===================================

const { supabaseAdmin } = require('../config/supabase');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * GET /api/reports/payroll-summary
 * Monthly payroll overview from the aggregated view
 */
const payrollSummary = asyncHandler(async (req, res) => {
  const { limit = 12 } = req.query;

  const { data, error } = await supabaseAdmin
    .from('payroll_summary')
    .select('*')
    .limit(Number(limit));

  if (error) throw error;

  res.json({ success: true, data });
});

/**
 * GET /api/reports/employee-ytd/:employee_id
 * Year-to-date totals for a specific employee
 */
const employeeYTD = asyncHandler(async (req, res) => {
  const { employee_id } = req.params;
  const { year = new Date().getFullYear() } = req.query;

  const { data: employee } = await supabaseAdmin
    .from('employees')
    .select('id, name, employee_code, department')
    .eq('id', employee_id)
    .single();

  if (!employee) {
    return res.status(404).json({ success: false, error: 'Employee not found.' });
  }

  const { data: records, error } = await supabaseAdmin
    .from('payroll_records')
    .select('*')
    .eq('employee_id', employee_id)
    .eq('year', Number(year))
    .order('month', { ascending: true });

  if (error) throw error;

  // Aggregate YTD totals
  const ytd = records.reduce(
    (acc, r) => ({
      total_gross_pay:    acc.total_gross_pay    + (r.gross_pay          || 0),
      total_deductions:   acc.total_deductions   + (r.total_deduction    || 0),
      total_net_salary:   acc.total_net_salary   + (r.bank_net_wages     || 0) + (r.net_cash || 0),
      total_pf:           acc.total_pf           + (r.pf_employee        || 0) + (r.pf_owner || 0),
      total_esi:          acc.total_esi          + (r.esi_employee       || 0) + (r.esi_owner || 0),
      total_professional_tax: acc.total_professional_tax + (r.professional_tax || 0),
      months_worked:      acc.months_worked      + 1,
    }),
    {
      total_gross_pay:        0, total_deductions:      0,
      total_net_salary:       0, total_pf:              0,
      total_esi:              0, total_professional_tax: 0,
      months_worked:          0,
    }
  );

  res.json({
    success: true,
    data: {
      employee,
      year: Number(year),
      ytd,
      monthly_breakdown: records,
    },
  });
});

/**
 * GET /api/reports/department-summary/:month_key
 * Department-wise payroll aggregation for a month
 */
const departmentSummary = asyncHandler(async (req, res) => {
  const { month_key } = req.params;

  if (!/^\d{4}-\d{2}$/.test(month_key)) {
    return res.status(400).json({ success: false, error: 'Invalid month format. Use YYYY-MM.' });
  }

  const { data, error } = await supabaseAdmin
    .from('payroll_records')
    .select(`
      gross_pay, total_deduction, bank_net_wages, net_cash, pf_employee, pf_owner, esi_employee, esi_owner,
      employees!inner (department)
    `)
    .eq('month_key', month_key);

  if (error) throw error;

  // Group by department
  const deptMap = {};
  data.forEach((r) => {
    const dept = r.employees.department || 'Unassigned';
    if (!deptMap[dept]) {
      deptMap[dept] = { department: dept, count: 0, gross_pay: 0, total_deduction: 0, net_salary: 0, pf: 0, esi: 0 };
    }
    deptMap[dept].count           += 1;
    deptMap[dept].gross_pay       += r.gross_pay          || 0;
    deptMap[dept].total_deduction += r.total_deduction    || 0;
    deptMap[dept].net_salary      += (r.bank_net_wages    || 0) + (r.net_cash || 0);
    deptMap[dept].pf              += (r.pf_employee       || 0) + (r.pf_owner || 0);
    deptMap[dept].esi             += (r.esi_employee      || 0) + (r.esi_owner || 0);
  });

  res.json({
    success: true,
    data: Object.values(deptMap).sort((a, b) => b.gross_pay - a.gross_pay),
    meta: { month_key },
  });
});

/**
 * GET /api/reports/audit-log
 * Retrieve audit log (admin only)
 */
const auditLog = asyncHandler(async (req, res) => {
  const { entity_type, limit = 50, offset = 0 } = req.query;

  let query = supabaseAdmin
    .from('audit_logs')
    .select(`
      *, users!user_id (username, full_name)
    `, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(Number(offset), Number(offset) + Number(limit) - 1);

  if (entity_type) {
    query = query.eq('entity_type', entity_type);
  }

  const { data, error, count } = await query;
  if (error) throw error;

  res.json({
    success: true,
    data,
    meta: { total: count, limit: Number(limit), offset: Number(offset) },
  });
});

module.exports = { payrollSummary, employeeYTD, departmentSummary, auditLog };
