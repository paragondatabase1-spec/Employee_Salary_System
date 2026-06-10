// ===================================
// Add Employee - Form Logic
// ===================================

class AddEmployeeForm {
  constructor() {
    this.form           = document.getElementById('employeeForm');
    this.targetMonthInput   = document.getElementById('targetMonth');
    this.targetMonthDisplay = document.getElementById('targetMonthDisplay');
    this.selectedMonth  = getCurrentMonthKey();
    
    this.init();
  }

  init() {
    this.setDefaultMonth();
    this.attachEventListeners();
    this.calculateFields(); // Initial calculation
  }

  setDefaultMonth() {
    const urlParams  = new URLSearchParams(window.location.search);
    const monthParam = urlParams.get('month');
    
    if (monthParam && /^\d{4}-\d{2}$/.test(monthParam)) {
      this.selectedMonth = monthParam;
    } else {
      this.selectedMonth = getCurrentMonthKey();
    }
    
    this.targetMonthInput.value = this.selectedMonth;
    this.updateMonthDisplay();
  }

  updateMonthDisplay() {
    const { year, month } = parseMonthKey(this.selectedMonth);
    this.targetMonthDisplay.textContent = `${getMonthName(month)} ${year}`;
  }

  attachEventListeners() {
    // Month selector
    this.targetMonthInput.addEventListener('change', (e) => {
      this.selectedMonth = e.target.value;
      this.updateMonthDisplay();
    });

    // Form submission
    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.addEmployee();
    });

    // Clear button
    document.getElementById('clearBtn').addEventListener('click', () => {
      this.clearForm();
    });

    // Auto-calculate on any writable input change
    const writableInputs = this.form.querySelectorAll('input:not(.readonly)');
    writableInputs.forEach((input) => {
      input.addEventListener('input', () => this.calculateFields());
    });
  }

  // ── Read all user-entered values ─────────────────────────────────────────
  readInputs() {
    return {
      totalDays:       parseFloat(document.getElementById('totalDays').value)       || 0,
      actualAbsent:    parseFloat(document.getElementById('actualAbsent').value)    || 0,
      bankDays:        parseFloat(document.getElementById('bankDays').value)        || 0,
      ot:              parseFloat(document.getElementById('ot').value)              || 0,
      dailyWage:       parseFloat(document.getElementById('dailyWage').value)       || 0,
      fullBasicPay:    parseFloat(document.getElementById('fullBasicPay').value)    || 0,
      fullAllowance:   parseFloat(document.getElementById('fullAllowance').value)   || 0,
      professionalTax: parseFloat(document.getElementById('professionalTax').value) || 0,
      upad:            parseFloat(document.getElementById('upad').value)            || 0,
      loan:            parseFloat(document.getElementById('loan').value)            || 0,
      totalLoan:       parseFloat(document.getElementById('totalLoan').value)       || 0,
    };
  }

  // ── Run calculateWages and populate all readonly fields ──────────────────
  calculateFields() {
    const inputs    = this.readInputs();
    const calculated = calculateWages(inputs);

    document.getElementById('actualWorkingDays').value = calculated.actualWorkingDays;
    document.getElementById('cashDays').value          = calculated.cashDays;
    document.getElementById('basicPay').value          = calculated.basicPay;
    document.getElementById('allowance').value         = calculated.allowance;
    document.getElementById('otWages').value           = calculated.otWages;
    document.getElementById('grossPay').value          = calculated.grossPay;
    document.getElementById('grossCash').value         = calculated.grossCash;
    document.getElementById('pfEmployee').value        = calculated.pfEmployee;
    document.getElementById('pfOwner').value           = calculated.pfOwner;
    document.getElementById('esiEmployee').value       = calculated.esiEmployee;
    document.getElementById('esiOwner').value          = calculated.esiOwner;
    document.getElementById('totalDeduction').value    = calculated.totalDeduction;
    document.getElementById('bankNetWages').value      = calculated.bankNetWages;
    document.getElementById('netCash').value           = calculated.netCash;
  }

  // ── Save employee record ─────────────────────────────────────────────────
  addEmployee() {
    const inputs     = this.readInputs();
    const calculated = calculateWages(inputs);

    const employee = {
      id:   Date.now(),
      name: document.getElementById('name').value.trim(),

      // User-entered (master rates)
      totalDays:       inputs.totalDays,
      dailyWage:       inputs.dailyWage,
      fullBasicPay:    inputs.fullBasicPay,
      fullAllowance:   inputs.fullAllowance,
      professionalTax: inputs.professionalTax,

      // User-entered (monthly variables)
      actualAbsent: inputs.actualAbsent,
      bankDays:     inputs.bankDays,
      ot:           inputs.ot,
      upad:         inputs.upad,
      loan:         inputs.loan,
      totalLoan:    inputs.totalLoan,

      // Auto-calculated (stored for display / export)
      actualWorkingDays: calculated.actualWorkingDays,
      cashDays:          calculated.cashDays,
      basicPay:          calculated.basicPay,
      allowance:         calculated.allowance,
      otWages:           calculated.otWages,
      grossPay:          calculated.grossPay,
      grossCash:         calculated.grossCash,
      pfEmployee:        calculated.pfEmployee,
      pfOwner:           calculated.pfOwner,
      esiEmployee:       calculated.esiEmployee,
      esiOwner:          calculated.esiOwner,
      totalDeduction:    calculated.totalDeduction,
      bankNetWages:      calculated.bankNetWages,
      netCash:           calculated.netCash,
    };

    // Validate
    const errors = validateEmployee(employee, this.selectedMonth);
    if (errors.length > 0) {
      errors.forEach(err => Toast.show(err, 'danger'));
      return;
    }

    // Save to month
    const monthEmployees = getMonthData(this.selectedMonth);
    monthEmployees.push(employee);
    saveMonthData(this.selectedMonth, monthEmployees);

    // Redirect to dashboard
    window.location.href = `index.html?month=${this.selectedMonth}&added=true&empName=${encodeURIComponent(employee.name)}`;
  }

  clearForm() {
    this.form.reset();
    document.querySelectorAll('.readonly').forEach((input) => {
      input.value = '';
    });
    Toast.show('Form fields cleared', 'info');
  }
}

// Bind to window.EMS namespace
window.EMS.AddForm = AddEmployeeForm;

// Initialize form instance under EMS namespace
document.addEventListener('DOMContentLoaded', () => {
  window.EMS.addFormInstance = new AddEmployeeForm();
});
