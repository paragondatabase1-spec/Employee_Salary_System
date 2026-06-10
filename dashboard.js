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
    
    // Excel Import Elements
    this.importBtn = document.getElementById('importBtn');
    this.importFileInput = document.getElementById('importFileInput');
    this.importModal = document.getElementById('importModal');
    this.closeImportModal = document.getElementById('closeImportModal');
    this.cancelImportBtn = document.getElementById('cancelImportBtn');
    this.confirmImportBtn = document.getElementById('confirmImportBtn');
    this.importSheetSelector = document.getElementById('importSheetSelector');
    this.importFileName = document.getElementById('importFileName');
    this.currentMonthLabel = document.getElementById('currentMonthLabel');
    this.previewTableBody = document.getElementById('previewTableBody');
    this.previewCountBadge = document.getElementById('previewCountBadge');
    this.mappingPreview = document.getElementById('mappingPreview');
    this.bulkStartYear = document.getElementById('bulkStartYear');
    this.activeWorkbook = null;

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

    // Import button triggers file selection
    this.importBtn?.addEventListener('click', () => {
      this.importFileInput?.click();
    });

    // File selection handler
    this.importFileInput?.addEventListener('change', (e) => {
      this.handleImportFileSelect(e);
    });

    // Close modal triggers
    this.closeImportModal?.addEventListener('click', () => {
      this.closeModal();
    });

    this.cancelImportBtn?.addEventListener('click', () => {
      this.closeModal();
    });

    // Listen to mode selector changes
    document.getElementsByName('importMode').forEach(radio => {
      radio.addEventListener('change', (e) => {
        this.toggleImportMode(e.target.value);
      });
    });

    // Listen to sheet selection change
    this.importSheetSelector?.addEventListener('change', () => {
      this.updateImportSheetPreview();
    });

    // Confirm import execution
    this.confirmImportBtn?.addEventListener('click', () => {
      this.executeImport();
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
        <!-- AUTO: totalDays from employee master -->
        <td class="calculated" data-field-display="totalDays">${formatNumber(emp.totalDays)}</td>
        <!-- GREEN: Actual Absent (user enters) -->
        <td contenteditable="true" data-field="actualAbsent" class="editable green-editable" title="Click to edit">${formatNumber(emp.actualAbsent)}</td>
        <!-- AUTO: actualWorkingDays = totalDays - actualAbsent -->
        <td class="calculated" data-field-display="actualWorkingDays">${formatNumber(emp.actualWorkingDays)}</td>
        <!-- GREEN: Bank Days (user enters) -->
        <td contenteditable="true" data-field="bankDays" class="editable green-editable" title="Click to edit">${formatNumber(emp.bankDays)}</td>
        <!-- AUTO: cashDays = actualWorkingDays - bankDays -->
        <td class="calculated" data-field-display="cashDays">${formatNumber(emp.cashDays)}</td>
        <!-- GREEN: OT hours (user enters) -->
        <td contenteditable="true" data-field="ot" class="editable green-editable" title="Click to edit">${formatNumber(emp.ot)}</td>
        <!-- AUTO: dailyWage from employee master -->
        <td class="calculated" data-field-display="dailyWage">${formatNumber(emp.dailyWage)}</td>
        <!-- AUTO: otWages = OT × dailyWage -->
        <td class="calculated" data-field-display="otWages">${formatNumber(emp.otWages)}</td>
        <!-- AUTO: basicPay = fullBasicPay × (workingDays/totalDays) -->
        <td class="calculated" data-field-display="basicPay">${formatNumber(emp.basicPay)}</td>
        <!-- AUTO: allowance = fullAllowance × (workingDays/totalDays) -->
        <td class="calculated" data-field-display="allowance">${formatNumber(emp.allowance)}</td>
        <!-- AUTO: grossPay = basicPay + allowance (OT goes to cash, NOT bank) -->
        <td class="calculated" data-field-display="grossPay"><strong>${formatNumber(emp.grossPay)}</strong></td>
        <!-- AUTO: grossCash = cashDays×dailyWage + otWages -->
        <td class="calculated" data-field-display="grossCash">${formatNumber(emp.grossCash)}</td>
        <!-- GREEN: UPAD advance (user enters — NOT deducted from bank) -->
        <td contenteditable="true" data-field="upad" class="editable green-editable" title="Click to edit">${formatNumber(emp.upad)}</td>
        <!-- GREEN: Loan this month (user enters) -->
        <td contenteditable="true" data-field="loan" class="editable green-editable" title="Click to edit">${formatNumber(emp.loan)}</td>
        <!-- AUTO: totalLoan = cumulative loan balance -->
        <td class="calculated" data-field-display="totalLoan">${formatNumber(emp.totalLoan)}</td>
        <!-- AUTO: pfEmployee = basicPay × 12% -->
        <td class="calculated" data-field-display="pfEmployee">${formatNumber(emp.pfEmployee)}</td>
        <!-- AUTO: pfOwner = basicPay × 12% -->
        <td class="calculated" data-field-display="pfOwner">${formatNumber(emp.pfOwner)}</td>
        <!-- AUTO: esiEmployee = grossPay × 0.75% -->
        <td class="calculated" data-field-display="esiEmployee">${formatNumber(emp.esiEmployee)}</td>
        <!-- AUTO: esiOwner = grossPay × 3.25% -->
        <td class="calculated" data-field-display="esiOwner">${formatNumber(emp.esiOwner)}</td>
        <!-- AUTO: professionalTax fixed per employee -->
        <td class="calculated" data-field-display="professionalTax">${formatNumber(emp.professionalTax)}</td>
        <!-- AUTO: totalDeduction = pfEmp + esiEmp + profTax + max(0, totalLoan-grossCash) -->
        <td class="calculated" data-field-display="totalDeduction"><strong>${formatNumber(emp.totalDeduction)}</strong></td>
        <!-- AUTO: bankNetWages = grossPay - totalDeduction -->
        <td class="calculated" data-field-display="bankNetWages"><strong>${formatNumber(emp.bankNetWages)}</strong></td>
        <!-- AUTO: netCash = grossCash - totalLoan -->
        <td class="calculated" data-field-display="netCash"><strong>${formatNumber(emp.netCash)}</strong></td>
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

    // Guard: only green editable fields should ever trigger this
    // grossCash is now auto-calculated — removed from editable list
    const EDITABLE_FIELDS = ['actualAbsent', 'bankDays', 'ot', 'upad', 'loan'];
    if (!EDITABLE_FIELDS.includes(field)) {
      // Revert any accidental edit and abort
      cell.textContent = cell.dataset.originalValue || cell.textContent;
      return;
    }

    // Find employee
    const employee = this.employees.find(emp => emp.id == employeeId);
    if (!employee) return;

    const oldValue = parseFloat(cell.dataset.originalValue) || 0;
    if (newValue === oldValue) return; // Value didn't change

    // Temporary copy for validation check
    const tempEmployee = JSON.parse(JSON.stringify(employee));
    tempEmployee[field] = newValue;

    // Absent days boundary check
    if (field === 'actualAbsent' && newValue > tempEmployee.totalDays) {
      Toast.show(`Validation failed: Absent days (${newValue}) cannot exceed Total Days (${tempEmployee.totalDays})`, 'danger');
      cell.textContent = formatNumber(oldValue);
      return;
    }

    // Absent days must be non-negative
    if (field === 'actualAbsent' && newValue < 0) {
      Toast.show(`Validation failed: Absent days cannot be negative`, 'danger');
      cell.textContent = formatNumber(oldValue);
      return;
    }

    // Bank Days cannot exceed Actual Working Days
    if (field === 'bankDays') {
      const workingDays = (parseFloat(tempEmployee.totalDays) || 0) - (parseFloat(tempEmployee.actualAbsent) || 0);
      if (newValue > workingDays) {
        Toast.show(`Validation failed: Bank Days (${newValue}) cannot exceed Actual Working Days (${workingDays})`, 'danger');
        cell.textContent = formatNumber(oldValue);
        return;
      }
      if (newValue < 0) {
        Toast.show(`Validation failed: Bank Days cannot be negative`, 'danger');
        cell.textContent = formatNumber(oldValue);
        return;
      }
    }

    // OT cannot be negative
    if (field === 'ot' && newValue < 0) {
      Toast.show(`Validation failed: OT hours cannot be negative`, 'danger');
      cell.textContent = formatNumber(oldValue);
      return;
    }

    // Capture state backup before applying modification for Undo capability
    const prevEmployeesState = JSON.parse(JSON.stringify(this.employees));

    // Update field
    employee[field] = newValue;

    // Recalculate all dependent/auto-generated fields
    const calculated = calculateWages(employee);
    Object.assign(employee, calculated);

    // Update all auto-generated cells in the row
    this.updateCalculatedCells(row, employee);

    // Auto-save
    this.saveCurrentMonth();
    
    // Update dashboard statistics telemetry
    this.updateEmployeeCount();

    // Show toast with Undo option
    const fieldLabels = {
      actualAbsent: 'Actual Absent',
      bankDays:     'Bank Days',
      ot:           'OT Hours',
      upad:         'UPAD (Advance)',
      loan:         'Loan',
    };
    Toast.show(`Updated ${employee.name}'s ${fieldLabels[field] || field} from ${formatNumber(oldValue)} to ${formatNumber(newValue)}`, 'info', {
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
    // Update all auto-generated cells via data-field-display attribute
    row.querySelectorAll('[data-field-display]').forEach(cell => {
      const field = cell.dataset.fieldDisplay;
      if (field && employee[field] !== undefined) {
        const strong = cell.querySelector('strong');
        const value  = formatNumber(employee[field]);
        if (strong) {
          strong.textContent = value;
        } else {
          cell.textContent = value;
        }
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

  // ── Excel Import Helpers and Logic ──────────────────────────────────────────
  closeModal() {
    if (this.importModal) {
      this.importModal.style.display = 'none';
    }
    if (this.importFileInput) {
      this.importFileInput.value = '';
    }
    this.activeWorkbook = null;
  }

  toggleImportMode(mode) {
    const currentContainer = document.getElementById('currentMonthOptions');
    const bulkContainer = document.getElementById('bulkYearOptions');
    
    if (mode === 'current') {
      if (currentContainer) currentContainer.style.display = 'block';
      if (bulkContainer) bulkContainer.style.display = 'none';
    } else {
      if (currentContainer) currentContainer.style.display = 'none';
      if (bulkContainer) bulkContainer.style.display = 'block';
    }
    this.updateImportSheetPreview();
  }

  handleImportFileSelect(e) {
    const file = e.target.files[0];
    if (!file) return;

    if (this.importFileName) {
      this.importFileName.textContent = file.name;
    }
    
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        this.activeWorkbook = workbook;

        // Clear and populate sheet selector
        if (this.importSheetSelector) {
          this.importSheetSelector.innerHTML = '';
          workbook.SheetNames.forEach(sheetName => {
            const opt = document.createElement('option');
            opt.value = sheetName;
            opt.textContent = sheetName;
            this.importSheetSelector.appendChild(opt);
          });
        }

        // Set current month label
        const { year, month } = parseMonthKey(this.currentMonth);
        const currentMonthName = getMonthName(month);
        if (this.currentMonthLabel) {
          this.currentMonthLabel.textContent = `${currentMonthName} ${year}`;
        }

        // Auto-select sheet matching current month name
        const matchIdx = workbook.SheetNames.findIndex(name => name.trim().toUpperCase() === currentMonthName.toUpperCase());
        if (matchIdx !== -1 && this.importSheetSelector) {
          this.importSheetSelector.selectedIndex = matchIdx;
        }

        // Reset radio buttons to 'current'
        const radioCurrent = document.getElementById('modeCurrent');
        if (radioCurrent) radioCurrent.checked = true;
        this.toggleImportMode('current');
        
        // Show modal
        if (this.importModal) {
          this.importModal.style.display = 'flex';
        }
      } catch (err) {
        console.error('Error reading Excel:', err);
        Toast.show('Invalid Excel file format or corrupted file.', 'danger');
        e.target.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  }

  findColumnIndex(headers, possibleNames) {
    return headers.findIndex(h => {
      if (!h) return false;
      const cleanH = String(h).replace(/\s+/g, ' ').trim().toUpperCase();
      return possibleNames.some(p => cleanH === p.toUpperCase());
    });
  }

  findExistingEmployeeMaster(name) {
    const allData = getAllData();
    const cleanName = name.trim().toUpperCase();
    for (const monthKey in allData) {
      const employees = allData[monthKey];
      if (Array.isArray(employees)) {
        const found = employees.find(emp => emp.name && emp.name.trim().toUpperCase() === cleanName);
        if (found) {
          return {
            fullBasicPay: parseFloat(found.fullBasicPay) || parseFloat(found.basicPay) || 0,
            fullAllowance: parseFloat(found.fullAllowance) || parseFloat(found.allowance) || 0,
            dailyWage: parseFloat(found.dailyWage) || 0,
            professionalTax: parseFloat(found.professionalTax) || 0
          };
        }
      }
    }
    return null;
  }

  parseSheetEmployees(sheetName, totalDaysFallback) {
    const sheet = this.activeWorkbook.Sheets[sheetName];
    if (!sheet) return [];

    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
    let headerRowIndex = -1;
    let headers = [];

    // Find the header row by looking for 'NAME'
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      if (row && row.some(cell => typeof cell === 'string' && cell.trim().toUpperCase() === 'NAME')) {
        headerRowIndex = r;
        headers = row.map(h => h ? String(h).trim() : '');
        break;
      }
    }

    if (headerRowIndex === -1) {
      console.warn(`No 'NAME' header found in sheet: ${sheetName}`);
      return [];
    }

    // Map column indices
    const nameIdx = this.findColumnIndex(headers, ['NAME', 'EMPLOYEE NAME']);
    const totalDaysIdx = this.findColumnIndex(headers, ['TOTAL DAY', 'TOTAL DAYS', 'TOTAL DAY ']);
    const absentIdx = this.findColumnIndex(headers, ['ACTUAL ABSENT', 'ABSENT']);
    const bankDaysIdx = this.findColumnIndex(headers, ['BANK DAY', 'BANK DAYS', 'BANK DAY ']);
    const otIdx = this.findColumnIndex(headers, ['OT', 'OVERTIME']);
    const dailyWageIdx = this.findColumnIndex(headers, ['DAILY WAGE', 'DAILY WAGES', 'RATE']);
    const basicPayIdx = this.findColumnIndex(headers, ['BASIC PAY', 'BASIC']);
    const allowanceIdx = this.findColumnIndex(headers, ['ALLOWENCE', 'ALLOWANCE']);
    const upadIdx = this.findColumnIndex(headers, ['UPAD', 'ADVANCE']);
    const loanIdx = this.findColumnIndex(headers, ['LOAN']);
    const totalLoanIdx = this.findColumnIndex(headers, ['TOTAL LOAN', 'CUMULATIVE LOAN']);
    const profTaxIdx = this.findColumnIndex(headers, ['PROFF TAX', 'PROF TAX', 'PROFESSIONAL TAX', 'PROFF TAX ']);

    if (nameIdx === -1) {
      console.warn(`Name column not found in sheet: ${sheetName}`);
      return [];
    }

    const employees = [];

    // Parse each row starting after headers
    for (let r = headerRowIndex + 1; r < rows.length; r++) {
      const row = rows[r];
      if (!row || row.length === 0) continue;

      const name = row[nameIdx];
      if (!name || typeof name !== 'string' || name.trim() === '' || name.toUpperCase().includes('TOTAL')) {
        continue;
      }

      // Extract raw values
      const parsedName = name.trim();
      const totalDays = parseFloat(row[totalDaysIdx]) || totalDaysFallback || 30;
      const actualAbsent = parseFloat(row[absentIdx]) || 0;
      const bankDays = parseFloat(row[bankDaysIdx]) || 0;
      const ot = parseFloat(row[otIdx]) || 0;
      const dailyWage = parseFloat(row[dailyWageIdx]) || 0;
      const basicPay = parseFloat(row[basicPayIdx]) || 0;
      const allowance = parseFloat(row[allowanceIdx]) || 0;
      const upad = parseFloat(row[upadIdx]) || 0;
      const loan = parseFloat(row[loanIdx]) || 0;
      const totalLoan = parseFloat(row[totalLoanIdx]) || 0;
      const professionalTax = parseFloat(row[profTaxIdx]) || 0;

      // Look up master values
      const master = this.findExistingEmployeeMaster(parsedName);
      const masterDailyWage = master ? master.dailyWage : dailyWage;
      const masterProfTax = master ? master.professionalTax : professionalTax;

      // Calculate base rates if not found in master
      let masterBasicPay = 0;
      let masterAllowance = 0;

      if (master) {
        masterBasicPay = master.fullBasicPay;
        masterAllowance = master.fullAllowance;
      } else {
        // Reverse pro-rating: fullBasicPay = basicPay * totalDays / actualWorkingDays
        const workingDays = totalDays - actualAbsent;
        masterBasicPay = workingDays > 0 ? (basicPay * totalDays / workingDays) : basicPay;
        masterAllowance = workingDays > 0 ? (allowance * totalDays / workingDays) : allowance;
      }

      // Round base rates nicely
      masterBasicPay = parseFloat(masterBasicPay.toFixed(0));
      masterAllowance = parseFloat(masterAllowance.toFixed(0));

      const inputs = {
        name: parsedName,
        totalDays: totalDays,
        dailyWage: masterDailyWage,
        fullBasicPay: masterBasicPay,
        fullAllowance: masterAllowance,
        professionalTax: masterProfTax,
        actualAbsent: actualAbsent,
        bankDays: bankDays,
        ot: ot,
        upad: upad,
        loan: loan,
        totalLoan: totalLoan
      };

      const calculated = calculateWages(inputs);

      employees.push({
        id: Date.now() + Math.random(), // Unique ID
        name: parsedName,
        totalDays: totalDays,
        dailyWage: masterDailyWage,
        fullBasicPay: masterBasicPay,
        fullAllowance: masterAllowance,
        professionalTax: masterProfTax,
        actualAbsent: actualAbsent,
        bankDays: bankDays,
        ot: ot,
        upad: upad,
        loan: loan,
        totalLoan: totalLoan,
        ...calculated
      });
    }

    return employees;
  }

  updateImportSheetPreview() {
    if (!this.previewTableBody) return;
    this.previewTableBody.innerHTML = '';
    
    const mode = document.querySelector('input[name="importMode"]:checked')?.value;
    
    if (mode === 'bulk') {
      if (this.mappingPreview) {
        this.mappingPreview.innerHTML = `<strong>Bulk Mode Mapping Info:</strong><br/>
          Will scan workbook sheets for matches with month names (e.g. <em>APRIL</em>, <em>MAY</em>, etc.).<br/>
          Ensure Excel columns match: <strong>NAME</strong>, <strong>TOTAL DAY</strong>, <strong>ACTUAL ABSENT</strong>, <strong>BANK DAY</strong>, etc.`;
      }
      if (this.previewCountBadge) {
        const matchingSheets = this.activeWorkbook ? this.activeWorkbook.SheetNames.filter(name => {
          const upper = name.trim().toUpperCase();
          const months = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
          return months.includes(upper);
        }) : [];
        this.previewCountBadge.textContent = `${matchingSheets.length} matching sheets detected`;
      }
      this.previewTableBody.innerHTML = `<tr><td colspan="7" class="text-center text-muted">Bulk Mode: Click 'Import Data' to import all matching month sheets.</td></tr>`;
      return;
    }

    if (!this.activeWorkbook || !this.importSheetSelector) return;
    const sheetName = this.importSheetSelector.value;
    if (!sheetName) return;

    try {
      const { year, month } = parseMonthKey(this.currentMonth);
      const daysInMonth = getDaysInMonth(year, month);
      const parsedEmployees = this.parseSheetEmployees(sheetName, daysInMonth);

      if (this.previewCountBadge) {
        this.previewCountBadge.textContent = `${parsedEmployees.length} employees detected`;
      }

      if (parsedEmployees.length === 0) {
        this.previewTableBody.innerHTML = `<tr><td colspan="7" class="text-center text-muted">No valid employee rows detected in this sheet. Ensure a 'NAME' column exists.</td></tr>`;
        if (this.mappingPreview) {
          this.mappingPreview.innerHTML = `<strong>Warning:</strong> No 'NAME' header found, or sheet is empty.`;
        }
        return;
      }

      // Update mapping preview description
      if (this.mappingPreview) {
        this.mappingPreview.innerHTML = `<strong>Mapping Successful:</strong><br/>
          Found <strong>${parsedEmployees.length}</strong> employees.<br/>
          Calculated matching base rates by reversing pro-rated values (or matching master data).`;
      }

      // Render first 5 employees
      const renderCount = Math.min(parsedEmployees.length, 5);
      for (let i = 0; i < renderCount; i++) {
        const emp = parsedEmployees[i];
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><strong>${emp.name}</strong></td>
          <td>${emp.totalDays}</td>
          <td>${emp.actualAbsent}</td>
          <td>${emp.bankDays}</td>
          <td>₹${emp.dailyWage}</td>
          <td>₹${emp.basicPay}</td>
          <td>₹${emp.allowance}</td>
        `;
        this.previewTableBody.appendChild(tr);
      }

      if (parsedEmployees.length > 5) {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td colspan="7" class="text-center text-muted">... and ${parsedEmployees.length - 5} more employees</td>`;
        this.previewTableBody.appendChild(tr);
      }
    } catch (err) {
      console.error('Preview error:', err);
      this.previewTableBody.innerHTML = `<tr><td colspan="7" class="text-center text-muted text-danger">Error rendering preview: ${err.message}</td></tr>`;
    }
  }

  mergeEmployees(targetMonthKey, newEmployees) {
    const currentEmployees = getMonthData(targetMonthKey);
    const updatedEmployees = [...currentEmployees];

    newEmployees.forEach(newEmp => {
      const existingIdx = updatedEmployees.findIndex(emp => emp.name.trim().toUpperCase() === newEmp.name.trim().toUpperCase());
      if (existingIdx !== -1) {
        newEmp.id = updatedEmployees[existingIdx].id;
        updatedEmployees[existingIdx] = newEmp;
      } else {
        updatedEmployees.push(newEmp);
      }
    });

    saveMonthData(targetMonthKey, updatedEmployees);
  }

  executeImport() {
    if (!this.activeWorkbook) return;
    const mode = document.querySelector('input[name="importMode"]:checked')?.value;
    
    if (mode === 'current') {
      const sheetName = this.importSheetSelector.value;
      if (!sheetName) {
        Toast.show('Please select a sheet to import.', 'warning');
        return;
      }

      try {
        const { year, month } = parseMonthKey(this.currentMonth);
        const daysInMonth = getDaysInMonth(year, month);
        const parsedEmployees = this.parseSheetEmployees(sheetName, daysInMonth);
        
        if (parsedEmployees.length === 0) {
          Toast.show('No employees found to import.', 'warning');
          return;
        }

        this.mergeEmployees(this.currentMonth, parsedEmployees);
        Toast.show(`Imported ${parsedEmployees.length} employees into ${getMonthName(month)} ${year}`, 'success');
        this.closeModal();
        this.loadMonth(this.currentMonth);
      } catch (err) {
        console.error('Import error:', err);
        Toast.show('Failed to import data: ' + err.message, 'danger');
      }
    } else if (mode === 'bulk') {
      const startYear = parseInt(this.bulkStartYear.value) || 2025;
      const monthNames = {
        'APRIL': 4, 'MAY': 5, 'JUNE': 6, 'JULY': 7, 'AUGUST': 8, 'SEPTEMBER': 9,
        'OCTOBER': 10, 'NOVEMBER': 11, 'DECEMBER': 12,
        'JANUARY': 1, 'FEBRUARY': 2, 'MARCH': 3
      };

      try {
        let importCount = 0;
        let sheetCount = 0;

        this.activeWorkbook.SheetNames.forEach(sheetName => {
          const upperSheet = sheetName.trim().toUpperCase();
          if (monthNames.hasOwnProperty(upperSheet)) {
            const monthNum = monthNames[upperSheet];
            const targetYear = monthNum >= 4 ? startYear : startYear + 1;
            const targetMonthKey = getMonthKey(targetYear, monthNum);
            const daysInMonth = getDaysInMonth(targetYear, monthNum);

            const parsedEmployees = this.parseSheetEmployees(sheetName, daysInMonth);
            if (parsedEmployees.length > 0) {
              this.mergeEmployees(targetMonthKey, parsedEmployees);
              importCount += parsedEmployees.length;
              sheetCount++;
            }
          }
        });

        if (sheetCount === 0) {
          Toast.show('No matching sheets (e.g. APRIL, MAY...) found for bulk import.', 'warning');
          return;
        }

        Toast.show(`Bulk imported ${importCount} records across ${sheetCount} months.`, 'success');
        this.closeModal();
        this.loadMonth(this.currentMonth);
      } catch (err) {
        console.error('Bulk import error:', err);
        Toast.show('Failed during bulk import: ' + err.message, 'danger');
      }
    }
  }
}

// Bind to window.EMS namespace
window.EMS.Dashboard = EmployeeDashboard;

// Initialize dashboard instance under EMS
document.addEventListener('DOMContentLoaded', () => {
  window.EMS.dashboardInstance = new EmployeeDashboard();
});
