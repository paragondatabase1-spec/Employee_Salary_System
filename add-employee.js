// ===================================
// Add Employee - Form Logic
// ===================================

class AddEmployeeForm {
  constructor() {
    this.form = document.getElementById('employeeForm');
    this.targetMonthInput = document.getElementById('targetMonth');
    this.targetMonthDisplay = document.getElementById('targetMonthDisplay');
    this.selectedMonth = getCurrentMonthKey();
    
    this.init();
  }

  init() {
    // Set default month
    this.setDefaultMonth();
    
    // Attach event listeners
    this.attachEventListeners();
  }

  setDefaultMonth() {
    // Check URL parameters for month
    const urlParams = new URLSearchParams(window.location.search);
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
    // Month selector change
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

    // Auto-calculate fields on input change
    const numericInputs = this.form.querySelectorAll(
      'input[type="number"]:not(.readonly)'
    );
    numericInputs.forEach((input) => {
      input.addEventListener('input', () => {
        this.calculateFields();
      });
    });
  }

  calculateFields() {
    // Get all input values
    const employee = {
      totalDays: parseFloat(document.getElementById('totalDays').value) || 0,
      actualAbsent: parseFloat(document.getElementById('actualAbsent').value) || 0,
      bankDays: parseFloat(document.getElementById('bankDays').value) || 0,
      cashDays: parseFloat(document.getElementById('cashDays').value) || 0,
      ot: parseFloat(document.getElementById('ot').value) || 0,
      dailyWage: parseFloat(document.getElementById('dailyWage').value) || 0,
      basicPay: parseFloat(document.getElementById('basicPay').value) || 0,
      allowance: parseFloat(document.getElementById('allowance').value) || 0,
      grossCash: parseFloat(document.getElementById('grossCash').value) || 0,
      upad: parseFloat(document.getElementById('upad').value) || 0,
      loan: parseFloat(document.getElementById('loan').value) || 0,
      totalLoan: parseFloat(document.getElementById('totalLoan').value) || 0,
      pfEmployee: parseFloat(document.getElementById('pfEmployee').value) || 0,
      pfOwner: parseFloat(document.getElementById('pfOwner').value) || 0,
      esiEmployee: parseFloat(document.getElementById('esiEmployee').value) || 0,
      esiOwner: parseFloat(document.getElementById('esiOwner').value) || 0,
      professionalTax: parseFloat(document.getElementById('professionalTax').value) || 0
    };

    // Calculate dependent fields
    const calculated = calculateWages(employee);

    // Update readonly fields
    document.getElementById('actualWorkingDays').value = calculated.actualWorkingDays;
    document.getElementById('otWages').value = calculated.otWages;
    document.getElementById('grossPay').value = calculated.grossPay;
    document.getElementById('totalDeduction').value = calculated.totalDeduction;
    document.getElementById('bankNetWages').value = calculated.bankNetWages;
    document.getElementById('netCash').value = calculated.netCash;
  }

  addEmployee() {
    // Get employee data
    const employee = {
      id: Date.now(),
      name: document.getElementById('name').value.trim(),
      totalDays: parseFloat(document.getElementById('totalDays').value) || 0,
      actualAbsent: parseFloat(document.getElementById('actualAbsent').value) || 0,
      actualWorkingDays: parseFloat(document.getElementById('actualWorkingDays').value) || 0,
      bankDays: parseFloat(document.getElementById('bankDays').value) || 0,
      cashDays: parseFloat(document.getElementById('cashDays').value) || 0,
      ot: parseFloat(document.getElementById('ot').value) || 0,
      dailyWage: parseFloat(document.getElementById('dailyWage').value) || 0,
      basicPay: parseFloat(document.getElementById('basicPay').value) || 0,
      allowance: parseFloat(document.getElementById('allowance').value) || 0,
      otWages: parseFloat(document.getElementById('otWages').value) || 0,
      grossPay: parseFloat(document.getElementById('grossPay').value) || 0,
      grossCash: parseFloat(document.getElementById('grossCash').value) || 0,
      upad: parseFloat(document.getElementById('upad').value) || 0,
      loan: parseFloat(document.getElementById('loan').value) || 0,
      totalLoan: parseFloat(document.getElementById('totalLoan').value) || 0,
      pfEmployee: parseFloat(document.getElementById('pfEmployee').value) || 0,
      pfOwner: parseFloat(document.getElementById('pfOwner').value) || 0,
      esiEmployee: parseFloat(document.getElementById('esiEmployee').value) || 0,
      esiOwner: parseFloat(document.getElementById('esiOwner').value) || 0,
      professionalTax: parseFloat(document.getElementById('professionalTax').value) || 0,
      totalDeduction: parseFloat(document.getElementById('totalDeduction').value) || 0,
      bankNetWages: parseFloat(document.getElementById('bankNetWages').value) || 0,
      netCash: parseFloat(document.getElementById('netCash').value) || 0
    };

    // Validate with calendar month bounds
    const errors = validateEmployee(employee, this.selectedMonth);
    if (errors.length > 0) {
      // Show modern toast alerts for each validation error
      errors.forEach(err => Toast.show(err, 'danger'));
      return;
    }

    // Get existing employees for the selected month
    const monthEmployees = getMonthData(this.selectedMonth);
    
    // Add new employee
    monthEmployees.push(employee);
    
    // Save to LocalStorage
    saveMonthData(this.selectedMonth, monthEmployees);

    // Redirect to dashboard with the selected month and show success toast
    window.location.href = `index.html?month=${this.selectedMonth}&added=true&empName=${encodeURIComponent(employee.name)}`;
  }

  clearForm() {
    this.form.reset();
    // Clear all readonly fields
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
