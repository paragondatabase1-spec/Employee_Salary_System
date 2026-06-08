// ===================================
// Employee Management System - Main JavaScript
// ===================================

class EmployeeManagementSystem {
  constructor() {
    this.employees = [];
    this.form = document.getElementById("employeeForm");
    this.tableBody = document.getElementById("employeeTableBody");
    this.employeeCount = document.getElementById("employeeCount");

    this.init();
  }

  init() {
    this.loadFromLocalStorage();
    this.attachEventListeners();
    this.setDefaultYear();
    this.renderTable();
    this.updateEmployeeCount();
  }

  setDefaultYear() {
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1;
    document.getElementById("recordYear").value = currentYear;
    document.getElementById("recordMonth").value = currentMonth;
  }

  attachEventListeners() {
    // Form submission
    this.form.addEventListener("submit", (e) => {
      e.preventDefault();
      this.addEmployee();
    });

    // Clear button
    document.getElementById("clearBtn").addEventListener("click", () => {
      this.clearForm();
    });

    // Export button
    document.getElementById("exportBtn").addEventListener("click", () => {
      this.exportToExcel();
    });

    // Filter buttons
    document.getElementById("applyFilterBtn").addEventListener("click", () => {
      this.applyFilter();
    });

    document.getElementById("clearFilterBtn").addEventListener("click", () => {
      this.clearFilter();
    });

    // Auto-calculate fields on input change
    const numericInputs = this.form.querySelectorAll(
      'input[type="number"]:not(.readonly)'
    );
    numericInputs.forEach((input) => {
      input.addEventListener("input", () => {
        this.calculateFields();
      });
    });
  }

  // ===================================
  // Calculation Methods
  // ===================================
  calculateFields() {
    // Get all input values
    const totalDays =
      parseFloat(document.getElementById("totalDays").value) || 0;
    const actualAbsent =
      parseFloat(document.getElementById("actualAbsent").value) || 0;
    const bankDays = parseFloat(document.getElementById("bankDays").value) || 0;
    const cashDays = parseFloat(document.getElementById("cashDays").value) || 0;
    const ot = parseFloat(document.getElementById("ot").value) || 0;
    const dailyWage =
      parseFloat(document.getElementById("dailyWage").value) || 0;
    const basicPay = parseFloat(document.getElementById("basicPay").value) || 0;
    const allowance =
      parseFloat(document.getElementById("allowance").value) || 0;
    const grossCash =
      parseFloat(document.getElementById("grossCash").value) || 0;

    // Deductions
    const upad = parseFloat(document.getElementById("upad").value) || 0;
    const loan = parseFloat(document.getElementById("loan").value) || 0;
    const totalLoan =
      parseFloat(document.getElementById("totalLoan").value) || 0;
    const pfEmployee =
      parseFloat(document.getElementById("pfEmployee").value) || 0;
    const esiEmployee =
      parseFloat(document.getElementById("esiEmployee").value) || 0;
    const professionalTax =
      parseFloat(document.getElementById("professionalTax").value) || 0;

    // Calculate: Actual Working Days = Total Days - Actual Absent
    const actualWorkingDays = totalDays - actualAbsent;
    document.getElementById("actualWorkingDays").value =
      actualWorkingDays.toFixed(2);

    // Calculate: OT Wages = OT Ã— Daily Wage
    const otWages = ot * dailyWage;
    document.getElementById("otWages").value = otWages.toFixed(2);

    // Calculate: Gross Pay = Basic Pay + Allowance + OT Wages
    const grossPay = basicPay + allowance + otWages;
    document.getElementById("grossPay").value = grossPay.toFixed(2);

    // Calculate: Total Deduction = UPAD + Loan + Total Loan + PF Employee + ESI Employee + Professional Tax
    const totalDeduction =
      upad + loan + totalLoan + pfEmployee + esiEmployee + professionalTax;
    document.getElementById("totalDeduction").value = totalDeduction.toFixed(2);

    // Calculate: Bank Net Wages = (Bank Days Ã— Daily Wage) + Allowance - Total Deduction
    const bankNetWages = bankDays * dailyWage + allowance - totalDeduction;
    document.getElementById("bankNetWages").value = bankNetWages.toFixed(2);

    // Calculate: Net Cash = Gross Cash - Total Deduction (or a portion based on cash days)
    // Using formula: Net Cash = (Cash Days Ã— Daily Wage) - (proportional deductions)
    const netCash = grossCash - totalDeduction;
    document.getElementById("netCash").value = netCash.toFixed(2);
  }

  // ===================================
  // Employee Management Methods
  // ===================================
  addEmployee() {
    // Validate required fields
    const name = document.getElementById("name").value.trim();
    if (!name) {
      alert("Please enter employee name");
      return;
    }

    const totalDays = parseFloat(document.getElementById("totalDays").value);
    const actualAbsent = parseFloat(
      document.getElementById("actualAbsent").value
    );
    const dailyWage = parseFloat(document.getElementById("dailyWage").value);
    const basicPay = parseFloat(document.getElementById("basicPay").value);

    if (
      isNaN(totalDays) ||
      isNaN(actualAbsent) ||
      isNaN(dailyWage) ||
      isNaN(basicPay)
    ) {
      alert("Please fill all required fields with valid numbers");
      return;
    }

    // Get month and year
    const month = parseInt(document.getElementById("recordMonth").value);
    const year = parseInt(document.getElementById("recordYear").value);

    if (!month || !year) {
      alert("Please select month and year");
      return;
    }

    // Create employee object
    const employee = {
      id: Date.now(), // Unique ID
      name: name,
      month: month,
      year: year,
      totalDays: totalDays,
      actualAbsent: actualAbsent,
      actualWorkingDays:
        parseFloat(document.getElementById("actualWorkingDays").value) || 0,
      bankDays: parseFloat(document.getElementById("bankDays").value) || 0,
      cashDays: parseFloat(document.getElementById("cashDays").value) || 0,
      ot: parseFloat(document.getElementById("ot").value) || 0,
      dailyWage: dailyWage,
      basicPay: basicPay,
      allowance: parseFloat(document.getElementById("allowance").value) || 0,
      otWages: parseFloat(document.getElementById("otWages").value) || 0,
      grossPay: parseFloat(document.getElementById("grossPay").value) || 0,
      grossCash: parseFloat(document.getElementById("grossCash").value) || 0,
      upad: parseFloat(document.getElementById("upad").value) || 0,
      loan: parseFloat(document.getElementById("loan").value) || 0,
      totalLoan: parseFloat(document.getElementById("totalLoan").value) || 0,
      pfEmployee: parseFloat(document.getElementById("pfEmployee").value) || 0,
      pfOwner: parseFloat(document.getElementById("pfOwner").value) || 0,
      esiEmployee:
        parseFloat(document.getElementById("esiEmployee").value) || 0,
      esiOwner: parseFloat(document.getElementById("esiOwner").value) || 0,
      professionalTax:
        parseFloat(document.getElementById("professionalTax").value) || 0,
      totalDeduction:
        parseFloat(document.getElementById("totalDeduction").value) || 0,
      bankNetWages:
        parseFloat(document.getElementById("bankNetWages").value) || 0,
      netCash: parseFloat(document.getElementById("netCash").value) || 0,
    };

    // Add to employees array
    this.employees.push(employee);

    // Save to LocalStorage
    this.saveToLocalStorage();

    // Render table
    this.renderTable();

    // Update count
    this.updateEmployeeCount();

    // Clear form
    this.clearForm();

    // Show success message
    alert(`Employee "${name}" added successfully!`);
  }

  deleteEmployee(id) {
    if (confirm("Are you sure you want to delete this employee?")) {
      this.employees = this.employees.filter((emp) => emp.id !== id);
      this.saveToLocalStorage();
      this.renderTable();
      this.updateEmployeeCount();
    }
  }

  clearForm() {
    this.form.reset();
    // Clear all readonly fields
    document.querySelectorAll(".readonly").forEach((input) => {
      input.value = "";
    });
  }

  // ===================================
  // Table Rendering
  // ===================================
  renderTable(filteredEmployees = null) {
    const employeesToRender = filteredEmployees || this.employees;

    if (employeesToRender.length === 0) {
      this.tableBody.innerHTML = `
                <tr class="empty-state">
                    <td colspan="27">No employees found matching the filter criteria.</td>
                </tr>
            `;
      return;
    }

    this.tableBody.innerHTML = employeesToRender
      .map(
        (emp) => `
            <tr>
                <td><strong>${emp.name}</strong></td>
                <td>${this.getMonthName(emp.month)}</td>
                <td>${emp.year}</td>
                <td>${emp.totalDays.toFixed(2)}</td>
                <td>${emp.actualAbsent.toFixed(2)}</td>
                <td>${emp.actualWorkingDays.toFixed(2)}</td>
                <td>${emp.bankDays.toFixed(2)}</td>
                <td>${emp.cashDays.toFixed(2)}</td>
                <td>${emp.ot.toFixed(2)}</td>
                <td>${emp.dailyWage.toFixed(2)}</td>
                <td>${emp.basicPay.toFixed(2)}</td>
                <td>${emp.allowance.toFixed(2)}</td>
                <td>${emp.otWages.toFixed(2)}</td>
                <td>${emp.grossPay.toFixed(2)}</td>
                <td>${emp.grossCash.toFixed(2)}</td>
                <td>${emp.upad.toFixed(2)}</td>
                <td>${emp.loan.toFixed(2)}</td>
                <td>${emp.totalLoan.toFixed(2)}</td>
                <td>${emp.pfEmployee.toFixed(2)}</td>
                <td>${emp.pfOwner.toFixed(2)}</td>
                <td>${emp.esiEmployee.toFixed(2)}</td>
                <td>${emp.esiOwner.toFixed(2)}</td>
                <td>${emp.professionalTax.toFixed(2)}</td>
                <td><strong>${emp.totalDeduction.toFixed(2)}</strong></td>
                <td><strong>${emp.bankNetWages.toFixed(2)}</strong></td>
                <td><strong>${emp.netCash.toFixed(2)}</strong></td>
                <td>
                    <button class="btn btn-danger" onclick="ems.deleteEmployee(${
                      emp.id
                    })">
                        Delete
                    </button>
                </td>
            </tr>
        `
      )
      .join("");
  }

  updateEmployeeCount(count = null) {
    const displayCount = count !== null ? count : this.employees.length;
    this.employeeCount.textContent = displayCount;
  }

  // ===================================
  // Helper Methods
  // ===================================
  getMonthName(monthNumber) {
    const months = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    ];
    return months[monthNumber - 1] || "Unknown";
  }

  getRecordsByYear(year) {
    return this.employees.filter(emp => emp.year === year);
  }

  getRecordsByYearMonth(year, month) {
    return this.employees.filter(emp => emp.year === year && emp.month === month);
  }

  // ===================================
  // Filter Methods
  // ===================================
  applyFilter() {
    const filterMonth = document.getElementById("filterMonth").value;
    const filterYear = document.getElementById("filterYear").value;

    if (!filterMonth && !filterYear) {
      alert("Please select at least one filter criterion");
      return;
    }

    let filtered = this.employees;

    if (filterMonth) {
      filtered = filtered.filter(emp => emp.month === parseInt(filterMonth));
    }

    if (filterYear) {
      filtered = filtered.filter(emp => emp.year === parseInt(filterYear));
    }

    this.renderTable(filtered);
    this.updateEmployeeCount(filtered.length);

    // Show filter info
    const filterInfo = document.getElementById("filterInfo");
    let filterText = "Showing records for: ";
    if (filterMonth) filterText += this.getMonthName(parseInt(filterMonth));
    if (filterMonth && filterYear) filterText += " ";  
    if (filterYear) filterText += filterYear;
    filterInfo.textContent = filterText;
    filterInfo.style.display = "block";
  }

  clearFilter() {
    document.getElementById("filterMonth").value = "";
    document.getElementById("filterYear").value = "";
    document.getElementById("filterInfo").style.display = "none";
    this.renderTable();
    this.updateEmployeeCount();
  }

  // ===================================
  // LocalStorage Methods
  // ===================================
  saveToLocalStorage() {
    localStorage.setItem("employees", JSON.stringify(this.employees));
  }

  loadFromLocalStorage() {
    const stored = localStorage.getItem("employees");
    if (stored) {
      try {
        this.employees = JSON.parse(stored);
      } catch (e) {
        console.error("Error loading from localStorage:", e);
        this.employees = [];
      }
    }
  }

  // ===================================
  // Export to Excel (with SheetJS)
  // ===================================
  exportToExcel() {
    if (this.employees.length === 0) {
      alert("No employees to export. Please add employees first.");
      return;
    }

    // CSV Headers
    const headers = [
      "Name",
      "Total Days",
      "Actual Absent",
      "Actual Working Days",
      "Bank Days",
      "Cash Days",
      "OT",
      "Daily Wage",
      "Basic Pay",
      "Allowance",
      "OT Wages",
      "Gross Pay",
      "Gross Cash",
      "UPAD",
      "Loan",
      "Total Loan",
      "PF Employee",
      "PF Owner",
      "ESI Employee",
      "ESI Owner",
      "Professional Tax",
      "Total Deduction",
      "Bank Net Wages",
      "Net Cash",
    ];

    // Convert employees to CSV rows
    const rows = this.employees.map((emp) => [
      emp.name,
      emp.totalDays,
      emp.actualAbsent,
      emp.actualWorkingDays,
      emp.bankDays,
      emp.cashDays,
      emp.ot,
      emp.dailyWage,
      emp.basicPay,
      emp.allowance,
      emp.otWages,
      emp.grossPay,
      emp.grossCash,
      emp.upad,
      emp.loan,
      emp.totalLoan,
      emp.pfEmployee,
      emp.pfOwner,
      emp.esiEmployee,
      emp.esiOwner,
      emp.professionalTax,
      emp.totalDeduction,
      emp.bankNetWages,
      emp.netCash,
    ]);

    // Combine headers and rows
    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.join(",")),
    ].join("\n");

    // Create blob and download
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);

    const date = new Date().toISOString().split("T")[0];
    link.setAttribute("href", url);
    link.setAttribute("download", `employee_payroll_${date}.csv`);
    link.style.visibility = "hidden";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    alert("Employee data exported successfully!");
  }
}

// Initialize the application
let ems;
document.addEventListener("DOMContentLoaded", () => {
  ems = new EmployeeManagementSystem();
});

