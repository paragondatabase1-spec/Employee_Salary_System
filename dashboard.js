// ===================================
// Dashboard - Employee Salary Management
// ===================================

class EmployeeDashboard {
  constructor() {
    this.currentMonth = getCurrentMonthKey();
    this.employees = [];
    this.monthSelector = document.getElementById('monthSelector');
    this.tableBody = document.getElementById('employeeTableBody');
    this.employeeCount = document.getElementById('employeeCount');
    this.monthDisplay = document.getElementById('monthDisplay');
    this.exportBtn = document.getElementById('exportBtn');
    this.saveIndicator = document.getElementById('saveIndicator');
    
    this.init();
  }

  init() {
    // Check for old data and migrate if needed
    migrateOldData();
    
    // Check URL parameters for month
    const urlParams = new URLSearchParams(window.location.search);
    const monthParam = urlParams.get('month');
    if (monthParam && /^\d{4}-\d{2}$/.test(monthParam)) {
      this.currentMonth = monthParam;
    }
    
    // Set up month selector
    this.initMonthSelector();
    
    // Attach event listeners
    this.attachEventListeners();
    
    // Load current month data
    this.loadMonth(this.currentMonth);

    // Display Toast notification if redirected after adding employee
    const addedParam = urlParams.get('added');
    const empName = urlParams.get('empName');
    if (addedParam && empName) {
      Toast.show(`Employee "${decodeURIComponent(empName)}" added successfully!`, 'success');
      // Clean up parameters in URL without reloading
      window.history.replaceState({}, document.title, window.location.pathname + `?month=${this.currentMonth}`);
    }
  }

  initMonthSelector() {
    // Set current month as default
    this.monthSelector.value = this.currentMonth;
    
    // Populate with existing months (optional - can add dynamically)
    this.updateMonthDisplay();
  }

  attachEventListeners() {
    // Month selector change
    this.monthSelector.addEventListener('change', (e) => {
      this.currentMonth = e.target.value;
      this.loadMonth(this.currentMonth);
    });

    // Export button
    this.exportBtn.addEventListener('click', () => {
      this.exportCurrentMonth();
    });

    // Previous/Next month buttons
    document.getElementById('prevMonth')?.addEventListener('click', () => {
      this.changeMonth(-1);
    });

    document.getElementById('nextMonth')?.addEventListener('click', () => {
      this.changeMonth(1);
    });

    // Backup button
    document.getElementById('backupBtn')?.addEventListener('click', () => {
      this.backupAllData();
    });

    // Restore button triggers file click
    const restoreBtn = document.getElementById('restoreBtn');
    const restoreInput = document.getElementById('restoreFileInput');
    restoreBtn?.addEventListener('click', () => {
      restoreInput?.click();
    });

    // File input change
    restoreInput?.addEventListener('change', (e) => {
      this.restoreData(e);
    });
  }

  loadMonth(monthKey) {
    this.currentMonth = monthKey;
    this.employees = getMonthData(monthKey);
    this.monthSelector.value = monthKey;
    this.updateMonthDisplay();
    this.renderTable();
    this.updateEmployeeCount();
  }

  changeMonth(offset) {
    const { year, month } = parseMonthKey(this.currentMonth);
    let newMonth = month + offset;
    let newYear = year;

    if (newMonth > 12) {
      newMonth = 1;
      newYear++;
    } else if (newMonth < 1) {
      newMonth = 12;
      newYear--;
    }

    this.loadMonth(getMonthKey(newYear, newMonth));
  }

  updateMonthDisplay() {
    const { year, month } = parseMonthKey(this.currentMonth);
    this.monthDisplay.textContent = `${getMonthName(month)} ${year}`;
  }

  renderTable() {
    if (this.employees.length === 0) {
      this.tableBody.innerHTML = `
        <tr class="empty-state">
          <td colspan="25">
            No employees found for ${this.monthDisplay.textContent}.
            <a href="add-employee.html?month=${this.currentMonth}" class="add-link">Add your first employee</a>
          </td>
        </tr>
      `;
      return;
    }

    this.tableBody.innerHTML = this.employees.map((emp, index) => `
      <tr data-employee-id="${emp.id}">
        <td><strong>${emp.name}</strong></td>
        <td contenteditable="true" data-field="totalDays" class="editable">${formatNumber(emp.totalDays)}</td>
        <td contenteditable="true" data-field="actualAbsent" class="editable">${formatNumber(emp.actualAbsent)}</td>
        <td class="calculated">${formatNumber(emp.actualWorkingDays)}</td>
        <td contenteditable="true" data-field="bankDays" class="editable">${formatNumber(emp.bankDays)}</td>
        <td contenteditable="true" data-field="cashDays" class="editable">${formatNumber(emp.cashDays)}</td>
        <td contenteditable="true" data-field="ot" class="editable">${formatNumber(emp.ot)}</td>
        <td contenteditable="true" data-field="dailyWage" class="editable">${formatNumber(emp.dailyWage)}</td>
        <td contenteditable="true" data-field="basicPay" class="editable">${formatNumber(emp.basicPay)}</td>
        <td contenteditable="true" data-field="allowance" class="editable">${formatNumber(emp.allowance)}</td>
        <td class="calculated">${formatNumber(emp.otWages)}</td>
        <td class="calculated">${formatNumber(emp.grossPay)}</td>
        <td contenteditable="true" data-field="grossCash" class="editable">${formatNumber(emp.grossCash)}</td>
        <td contenteditable="true" data-field="upad" class="editable">${formatNumber(emp.upad)}</td>
        <td contenteditable="true" data-field="loan" class="editable">${formatNumber(emp.loan)}</td>
        <td contenteditable="true" data-field="totalLoan" class="editable">${formatNumber(emp.totalLoan)}</td>
        <td contenteditable="true" data-field="pfEmployee" class="editable">${formatNumber(emp.pfEmployee)}</td>
        <td contenteditable="true" data-field="pfOwner" class="editable">${formatNumber(emp.pfOwner)}</td>
        <td contenteditable="true" data-field="esiEmployee" class="editable">${formatNumber(emp.esiEmployee)}</td>
        <td contenteditable="true" data-field="esiOwner" class="editable">${formatNumber(emp.esiOwner)}</td>
        <td contenteditable="true" data-field="professionalTax" class="editable">${formatNumber(emp.professionalTax)}</td>
        <td class="calculated"><strong>${formatNumber(emp.totalDeduction)}</strong></td>
        <td class="calculated"><strong>${formatNumber(emp.bankNetWages)}</strong></td>
        <td class="calculated"><strong>${formatNumber(emp.netCash)}</strong></td>
        <td>
          <button class="btn btn-danger btn-small delete-btn" data-id="${emp.id}">
            Delete
          </button>
        </td>
      </tr>
    `).join('');

    // Attach dynamic click handlers (Decouples JS from inline HTML scope)
    this.attachTableActionListeners();
    
    // Attach edit listeners
    this.attachCellEditListeners();
  }

  attachTableActionListeners() {
    this.tableBody.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        this.deleteEmployee(id);
      });
    });
  }

  attachCellEditListeners() {
    const editableCells = this.tableBody.querySelectorAll('[contenteditable="true"]');
    
    editableCells.forEach(cell => {
      cell.addEventListener('blur', (e) => this.handleCellEdit(e));
      cell.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          cell.blur();
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          cell.textContent = cell.dataset.originalValue || cell.textContent;
          cell.blur();
        }
      });
      cell.addEventListener('focus', (e) => {
        cell.dataset.originalValue = cell.textContent;
      });
    });
  }

  handleCellEdit(event) {
    const cell = event.target;
    const row = cell.closest('tr');
    const employeeId = row.dataset.employeeId;
    const field = cell.dataset.field;
    const newValue = parseFloat(cell.textContent) || 0;

    // Find employee
    const employee = this.employees.find(emp => emp.id == employeeId);
    if (!employee) return;

    const oldValue = parseFloat(cell.dataset.originalValue) || 0;
    if (newValue === oldValue) return; // Value didn't change

    // Temporary copy for validation check
    const tempEmployee = JSON.parse(JSON.stringify(employee));
    tempEmployee[field] = newValue;
    
    // Calendar Boundary check (Max Days in selected month)
    const { year, month } = parseMonthKey(this.currentMonth);
    const maxDays = getDaysInMonth(year, month);
    
    if (field === 'totalDays' && newValue > maxDays) {
      Toast.show(`Validation failed: Total Days (${newValue}) cannot exceed the number of days in the month (${maxDays})`, 'danger');
      cell.textContent = formatNumber(oldValue);
      return;
    }

    // Absent days boundary check
    if (field === 'actualAbsent' && newValue > tempEmployee.totalDays) {
      Toast.show(`Validation failed: Absent days (${newValue}) cannot exceed Total Days (${tempEmployee.totalDays})`, 'danger');
      cell.textContent = formatNumber(oldValue);
      return;
    }

    // Total days lower bound check (cannot be less than absent days)
    if (field === 'totalDays' && newValue < tempEmployee.actualAbsent) {
      Toast.show(`Validation failed: Total Days (${newValue}) cannot be less than Absent Days (${tempEmployee.actualAbsent})`, 'danger');
      cell.textContent = formatNumber(oldValue);
      return;
    }

    // Run Bank + Cash Days validation against Actual Working Days
    const workingDays = (parseFloat(tempEmployee.totalDays) || 0) - (parseFloat(tempEmployee.actualAbsent) || 0);
    const bankDays = parseFloat(tempEmployee.bankDays) || 0;
    const cashDays = parseFloat(tempEmployee.cashDays) || 0;
    
    if (bankDays + cashDays > workingDays) {
      Toast.show(`Validation failed: Bank Days (${bankDays}) + Cash Days (${cashDays}) cannot exceed Actual Working Days (${workingDays})`, 'danger');
      cell.textContent = formatNumber(oldValue); // revert cell value in UI
      return;
    }

    // Capture state backup before applying modification for Undo capability
    const prevEmployeesState = JSON.parse(JSON.stringify(this.employees));

    // Update field
    employee[field] = newValue;

    // Recalculate dependent fields
    const calculated = calculateWages(employee);
    Object.assign(employee, calculated);

    // Update calculated cells in the row
    this.updateCalculatedCells(row, employee);

    // Auto-save
    this.saveCurrentMonth();
    
    // Update dashboard statistics telemetry
    this.updateEmployeeCount();

    // Show toast with Undo option
    Toast.show(`Updated ${employee.name}'s ${field} from ${formatNumber(oldValue)} to ${formatNumber(newValue)}`, 'info', {
      label: 'Undo',
      callback: () => {
        this.employees = prevEmployeesState;
        this.saveCurrentMonth();
        this.renderTable();
        this.updateEmployeeCount();
        Toast.show('Changes reverted', 'success');
      }
    });
  }

  updateCalculatedCells(row, employee) {
    const cells = row.querySelectorAll('.calculated');
    const calculatedFields = [
      'actualWorkingDays', 'otWages', 'grossPay', 
      'totalDeduction', 'bankNetWages', 'netCash'
    ];
    
    cells.forEach((cell, index) => {
      const field = calculatedFields[index];
      if (field && employee[field] !== undefined) {
        cell.textContent = formatNumber(employee[field]);
      }
    });
  }

  saveCurrentMonth() {
    saveMonthData(this.currentMonth, this.employees);
    this.showSaveIndicator();
  }

  showSaveIndicator() {
    if (!this.saveIndicator) return;
    
    this.saveIndicator.textContent = 'Saving...';
    this.saveIndicator.style.display = 'inline-block';
    
    setTimeout(() => {
      this.saveIndicator.textContent = 'Saved ✓';
      setTimeout(() => {
        this.saveIndicator.style.display = 'none';
      }, 1000);
    }, 300);
  }

  deleteEmployee(id) {
    const employeeToDelete = this.employees.find(emp => emp.id == id);
    if (!employeeToDelete) return;

    // Save state backup for Undo restore
    const prevEmployeesState = JSON.parse(JSON.stringify(this.employees));

    // Remove employee immediately in memory
    this.employees = this.employees.filter(emp => emp.id != id);
    this.saveCurrentMonth();
    this.renderTable();
    this.updateEmployeeCount();

    // Show custom toast with Undo option
    Toast.show(`Employee "${employeeToDelete.name}" deleted`, 'warning', {
      label: 'Undo',
      callback: () => {
        this.employees = prevEmployeesState;
        this.saveCurrentMonth();
        this.renderTable();
        this.updateEmployeeCount();
        Toast.show('Employee restored', 'success');
      }
    });
  }

  updateEmployeeCount() {
    this.employeeCount.textContent = this.employees.length;
    
    // Calculate telemetry sums
    let totalNet = 0;
    let totalDed = 0;
    
    this.employees.forEach(emp => {
      totalNet += (parseFloat(emp.bankNetWages) || 0) + (parseFloat(emp.netCash) || 0);
      totalDed += parseFloat(emp.totalDeduction) || 0;
    });
    
    const totalNetSalaryEl = document.getElementById('totalNetSalary');
    const totalDeductionsEl = document.getElementById('totalDeductions');
    
    if (totalNetSalaryEl) {
      totalNetSalaryEl.textContent = '₹' + totalNet.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    if (totalDeductionsEl) {
      totalDeductionsEl.textContent = '₹' + totalDed.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
  }

  exportCurrentMonth() {
    if (this.employees.length === 0) {
      Toast.show('No employees to export for this month.', 'warning');
      return;
    }

    try {
      const { year, month } = parseMonthKey(this.currentMonth);
      const monthName = getMonthName(month);

      // Headers
      const headers = [
        "Name", "Total Days", "Actual Absent", "Actual Working Days",
        "Bank Days", "Cash Days", "OT", "Daily Wage", "Basic Pay", "Allowance",
        "OT Wages", "Gross Pay", "Gross Cash", "UPAD", "Loan", "Total Loan",
        "PF Employee", "PF Owner", "ESI Employee", "ESI Owner", "Professional Tax",
        "Total Deduction", "Bank Net Wages", "Net Cash"
      ];

      // Data rows
      const data = this.employees.map(emp => [
        emp.name, emp.totalDays, emp.actualAbsent, emp.actualWorkingDays,
        emp.bankDays, emp.cashDays, emp.ot, emp.dailyWage, emp.basicPay, emp.allowance,
        emp.otWages, emp.grossPay, emp.grossCash, emp.upad, emp.loan, emp.totalLoan,
        emp.pfEmployee, emp.pfOwner, emp.esiEmployee, emp.esiOwner, emp.professionalTax,
        emp.totalDeduction, emp.bankNetWages, emp.netCash
      ]);

      // Create worksheet
      const worksheetData = [headers, ...data];
      const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
      
      // Create workbook
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, monthName);
      
      // Export
      XLSX.writeFile(workbook, `Payroll_${this.currentMonth}.xlsx`);
      
      Toast.show(`Exported ${this.employees.length} employees for ${monthName} ${year}`, 'success');
    } catch (error) {
      console.error('Excel export error:', error);
      Toast.show('Excel export failed. Please check if the file is locked or permissions are blocked.', 'danger');
    }
  }

  // Backup Local Storage data as JSON
  backupAllData() {
    const rawData = localStorage.getItem('ems_data');
    if (!rawData || rawData === '{}') {
      Toast.show('No payroll data to backup.', 'warning');
      return;
    }

    try {
      const blob = new Blob([rawData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `EMS_Backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      Toast.show('Backup downloaded successfully', 'success');
    } catch (e) {
      console.error('Backup error:', e);
      Toast.show('Failed to generate backup file.', 'danger');
    }
  }

  // Restore Local Storage data from JSON Backup
  restoreData(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importedData = JSON.parse(e.target.result);
        
        // Simple Schema verification
        if (typeof importedData !== 'object' || importedData === null || Array.isArray(importedData)) {
          throw new Error('Invalid JSON structure.');
        }

        let keyCount = 0;
        for (const key in importedData) {
          if (!/^\d{4}-\d{2}$/.test(key) || !Array.isArray(importedData[key])) {
            throw new Error('Invalid month configuration or employee layout.');
          }
          keyCount++;
        }

        // Commit restore
        localStorage.setItem('ems_data', JSON.stringify(importedData));
        Toast.show(`Success: Restored ${keyCount} months of records! Reloading...`, 'success');
        
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } catch (err) {
        console.error('Import error:', err);
        Toast.show('Failed to restore backup: File is invalid or corrupted.', 'danger');
      }
    };
    reader.readAsText(file);
    event.target.value = ''; // reset file input
  }
}

// Bind to window.EMS namespace
window.EMS.Dashboard = EmployeeDashboard;

// Initialize dashboard instance under EMS
document.addEventListener('DOMContentLoaded', () => {
  window.EMS.dashboardInstance = new EmployeeDashboard();
});
