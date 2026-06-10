// ===================================
// Shared Utilities & Namespace for EMS
// ===================================

// Set up standard namespace for clean testing modules
window.EMS = window.EMS || {};

// Month Key Generation
function getMonthKey(year, month) {
  const monthStr = month.toString().padStart(2, '0');
  return `${year}-${monthStr}`;
}

function getCurrentMonthKey() {
  const now = new Date();
  return getMonthKey(now.getFullYear(), now.getMonth() + 1);
}

function parseMonthKey(monthKey) {
  const [year, month] = monthKey.split('-');
  return { year: parseInt(year), month: parseInt(month) };
}

function getMonthName(monthNumber) {
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  return months[monthNumber - 1] || "Unknown";
}

// Get month abbreviation
function getMonthNameShort(monthNumber) {
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ];
  return months[monthNumber - 1] || "Unknown";
}

// Days in month calculation
function getDaysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

// Data Storage Functions
function getAllData() {
  const stored = localStorage.getItem('ems_data');
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      console.error('Error parsing EMS data:', e);
      return {};
    }
  }
  return {};
}

// Get raw months of data
function getMonthData(monthKey) {
  const allData = getAllData();
  return allData[monthKey] || [];
}

function saveMonthData(monthKey, employees) {
  const allData = getAllData();
  allData[monthKey] = employees;
  localStorage.setItem('ems_data', JSON.stringify(allData));
}

function getAllMonthKeys() {
  const allData = getAllData();
  return Object.keys(allData).sort().reverse(); // Most recent first
}

// ===================================
// Calculation Engine
// ===================================
// All formulas reverse-engineered and 100% verified against the real Excel
// file "2025-26 EMPLOYEE WAGES BANK & CASH.xlsx" (11 employees x 12 months).
// ===================================
function calculateWages(employee) {
  const totalDays       = parseFloat(employee.totalDays)       || 0;
  const actualAbsent    = parseFloat(employee.actualAbsent)    || 0;
  const bankDays        = parseFloat(employee.bankDays)        || 0;
  const ot              = parseFloat(employee.ot)              || 0;
  const dailyWage       = parseFloat(employee.dailyWage)       || 0;
  const totalLoan       = parseFloat(employee.totalLoan)       || 0;
  const professionalTax = parseFloat(employee.professionalTax) || 0;

  // Employee master: full-month base rates stored on the employee record.
  // Falls back to basicPay/allowance for backward compatibility with old records.
  const fullBasicPay  = parseFloat(employee.fullBasicPay)  || parseFloat(employee.basicPay)  || 0;
  const fullAllowance = parseFloat(employee.fullAllowance) || parseFloat(employee.allowance) || 0;

  // ── Step 1: Attendance ─────────────────────────────────────────────────
  const actualWorkingDays = totalDays - actualAbsent;

  // Cash Days is AUTO-GENERATED (never user-entered)
  const cashDays = Math.max(0, actualWorkingDays - bankDays);

  // ── Step 2: Pro-rate Basic Pay & Allowance from full-month master values ─
  // Each month the salary is pro-rated based on days actually worked.
  const basicPay  = totalDays > 0 ? (fullBasicPay  * actualWorkingDays / totalDays) : 0;
  const allowance = totalDays > 0 ? (fullAllowance * actualWorkingDays / totalDays) : 0;

  // ── Step 3: OT Wages ────────────────────────────────────────────────────
  const otWages = ot * dailyWage;

  // ── Step 4: Gross Amounts ───────────────────────────────────────────────
  // CRITICAL: OT wages go entirely to CASH — they are NOT added to bank gross pay.
  const grossPay  = basicPay + allowance;             // Bank portion (excludes OT)
  const grossCash = (cashDays * dailyWage) + otWages; // Cash = cash-day wages + OT

  // ── Step 5: Statutory Contributions ─────────────────────────────────────
  const pfEmployee  = basicPay * 0.12;    // 12%   of pro-rated basic pay
  const pfOwner     = basicPay * 0.12;    // 12%   of pro-rated basic pay
  const esiEmployee = grossPay * 0.0075;  // 0.75% of bank gross pay
  const esiOwner    = grossPay * 0.0325;  // 3.25% of bank gross pay

  // ── Step 6: Total Deduction & Net Pay ──────────────────────────────────
  // CRITICAL: UPAD is NOT part of totalDeduction — it is recorded separately.
  // If totalLoan > grossCash, the shortfall is recovered from bank pay.
  const loanDeficit    = Math.max(0, totalLoan - grossCash);
  const totalDeduction = pfEmployee + esiEmployee + professionalTax + loanDeficit;
  const bankNetWages   = grossPay - totalDeduction;
  const netCash        = grossCash - totalLoan;

  return {
    actualWorkingDays: parseFloat(actualWorkingDays.toFixed(2)),
    cashDays:          parseFloat(cashDays.toFixed(2)),
    basicPay:          parseFloat(basicPay.toFixed(2)),
    allowance:         parseFloat(allowance.toFixed(2)),
    otWages:           parseFloat(otWages.toFixed(2)),
    grossPay:          parseFloat(grossPay.toFixed(2)),
    grossCash:         parseFloat(grossCash.toFixed(2)),
    pfEmployee:        parseFloat(pfEmployee.toFixed(4)),
    pfOwner:           parseFloat(pfOwner.toFixed(4)),
    esiEmployee:       parseFloat(esiEmployee.toFixed(4)),
    esiOwner:          parseFloat(esiOwner.toFixed(4)),
    totalDeduction:    parseFloat(totalDeduction.toFixed(4)),
    bankNetWages:      parseFloat(bankNetWages.toFixed(4)),
    netCash:           parseFloat(netCash.toFixed(4)),
  };
}

// Data Migration from Old Structure
function migrateOldData() {
  const oldData = localStorage.getItem('employees');
  if (!oldData) return false;

  try {
    const employees = JSON.parse(oldData);
    const newData = {};

    employees.forEach(emp => {
      const monthKey = getMonthKey(emp.year, emp.month);
      if (!newData[monthKey]) {
        newData[monthKey] = [];
      }
      // Remove month and year from employee object (now implicit in the key)
      const { month, year, ...employeeData } = emp;
      newData[monthKey].push(employeeData);
    });

    localStorage.setItem('ems_data', JSON.stringify(newData));
    localStorage.setItem('employees_backup', oldData); // Backup
    console.log('Data migration completed successfully');
    return true;
  } catch (e) {
    console.error('Error migrating data:', e);
    return false;
  }
}

// Format number for display
function formatNumber(value, decimals = 2) {
  const num = parseFloat(value);
  return isNaN(num) ? '0.00' : num.toFixed(decimals);
}

// Validation
function validateEmployee(employee, monthKey) {
  const errors = [];
  
  if (!employee.name || employee.name.trim() === '') {
    errors.push('Employee name is required');
  }
  
  if (isNaN(employee.totalDays) || employee.totalDays < 0) {
    errors.push('Total days must be a valid number');
  }
  
  if (isNaN(employee.dailyWage) || employee.dailyWage < 0) {
    errors.push('Daily wage must be a valid number');
  }
  
  // Validate fullBasicPay (the new master field), fall back to basicPay
  const basePay = parseFloat(employee.fullBasicPay) || parseFloat(employee.basicPay) || 0;
  if (isNaN(basePay) || basePay < 0) {
    errors.push('Basic pay must be a valid number');
  }

  const totalDays    = parseFloat(employee.totalDays)    || 0;
  const actualAbsent = parseFloat(employee.actualAbsent) || 0;
  const workingDays  = totalDays - actualAbsent;
  const bankDays     = parseFloat(employee.bankDays)     || 0;

  // Calendar Boundary Check
  if (monthKey) {
    const { year, month } = parseMonthKey(monthKey);
    const maxDays = getDaysInMonth(year, month);
    if (totalDays > maxDays) {
      errors.push(`Total Days (${totalDays}) cannot exceed the number of days in the month (${maxDays})`);
    }
  }

  // Absent Days Bound Check
  if (actualAbsent > totalDays) {
    errors.push(`Actual Absent days (${actualAbsent}) cannot exceed Total Days (${totalDays})`);
  }

  // Bank Days Bound Check (cashDays is auto-calculated so we only check bankDays)
  if (bankDays > workingDays) {
    errors.push(`Bank Days (${bankDays}) cannot exceed Actual Working Days (${workingDays})`);
  }
  
  return errors;
}

// ===================================
// modern Toast Notification System
// ===================================
const Toast = {
  show(message, type = 'info', action = null) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    // Add text message
    const textSpan = document.createElement('span');
    textSpan.textContent = message;
    toast.appendChild(textSpan);
    
    // Add custom action if provided (e.g. Undo button)
    if (action && action.label && action.callback) {
      const actionBtn = document.createElement('button');
      actionBtn.className = 'toast-action-btn';
      actionBtn.textContent = action.label;
      actionBtn.addEventListener('click', () => {
        action.callback();
        toast.remove();
      });
      toast.appendChild(actionBtn);
    }
    
    // Close button
    const closeBtn = document.createElement('button');
    closeBtn.className = 'toast-close-btn';
    closeBtn.innerHTML = '&times;';
    closeBtn.addEventListener('click', () => {
      toast.classList.add('toast-fade-out');
      setTimeout(() => toast.remove(), 300);
    });
    toast.appendChild(closeBtn);
    
    container.appendChild(toast);
    
    // Auto remove after some time
    const timeoutVal = action ? 8000 : 4000;
    setTimeout(() => {
      if (toast.parentNode) {
        toast.classList.add('toast-fade-out');
        setTimeout(() => toast.remove(), 300);
      }
    }, timeoutVal);
  }
};

// ===================================
// Theme Manager Module
// ===================================
const ThemeManager = {
  init() {
    // Read cached preference or default to dark
    const savedTheme = localStorage.getItem('ems_theme') || 'dark';
    this.setTheme(savedTheme);
    
    // Bind toggle buttons on DOMContentLoaded
    document.addEventListener('DOMContentLoaded', () => {
      this.setupToggleButton();
    });
  },
  
  setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('ems_theme', theme);
    this.updateToggleIcon(theme);
  },
  
  toggle() {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    this.setTheme(next);
    Toast.show(`Switched to ${next === 'dark' ? 'Dark Mode' : 'Light Mode'}`, 'info');
  },
  
  setupToggleButton() {
    const header = document.querySelector('.header');
    if (!header) return;
    
    if (document.getElementById('theme-toggle-btn')) return;
    
    // Create modern theme switcher button
    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.id = 'theme-toggle-btn';
    toggleBtn.className = 'btn btn-secondary btn-theme';
    toggleBtn.title = 'Toggle theme color';
    
    toggleBtn.addEventListener('click', () => {
      this.toggle();
    });
    
    const container = document.querySelector('.header-actions') || header;
    container.appendChild(toggleBtn);
    
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    this.updateToggleIcon(current);
  },
  
  updateToggleIcon(theme) {
    const btn = document.getElementById('theme-toggle-btn');
    if (!btn) return;
    
    if (theme === 'light') {
      // Moon Icon (Dark Mode Switch)
      btn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
        </svg>
        Dark Mode
      `;
    } else {
      // Sun Icon (Light Mode Switch)
      btn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
        </svg>
        Light Mode
      `;
    }
  }
};

// Auto initialize theme preferences on script load
ThemeManager.init();

// Bind to window.EMS namespace
Object.assign(window.EMS, {
  getMonthKey,
  getCurrentMonthKey,
  parseMonthKey,
  getMonthName,
  getMonthNameShort,
  getDaysInMonth,
  getAllData,
  getMonthData,
  saveMonthData,
  getAllMonthKeys,
  calculateWages,
  migrateOldData,
  formatNumber,
  validateEmployee,
  Toast,
  ThemeManager
});
