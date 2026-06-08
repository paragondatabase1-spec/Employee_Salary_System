// ===================================
// EMS API Client — Frontend ↔ Backend Bridge
// ===================================
// Replaces localStorage-based data storage with
// real REST API calls to the Express/Supabase backend.
// ===================================

const EMS_API = (function () {
  const BASE_URL = 'http://localhost:3000/api';

  // ── Token Management ─────────────────────────────────────────
  function getToken() {
    const session = localStorage.getItem('ems_session');
    if (!session) return null;
    try {
      return JSON.parse(session).token;
    } catch {
      return null;
    }
  }

  function getAuthHeaders() {
    const token = getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  // ── Base Fetch Utility ───────────────────────────────────────
  async function request(endpoint, options = {}) {
    const url = `${BASE_URL}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
        ...options.headers,
      },
      ...options,
    };

    if (config.body && typeof config.body === 'object') {
      config.body = JSON.stringify(config.body);
    }

    const res = await fetch(url, config);
    const data = await res.json().catch(() => ({ success: false, error: 'Invalid server response.' }));

    if (!res.ok) {
      // Handle 401 — session expired, redirect to login
      if (res.status === 401) {
        localStorage.removeItem('ems_session');
        window.location.href = 'login.html';
        return;
      }
      throw Object.assign(new Error(data.error || 'Request failed'), { response: data });
    }

    return data;
  }

  // ── Auth API ─────────────────────────────────────────────────
  const Auth = {
    async register(username, password, fullName) {
      return request('/auth/register', {
        method: 'POST',
        body: { username, password, full_name: fullName },
      });
    },

    async login(username, password) {
      const res = await request('/auth/login', {
        method: 'POST',
        body: { username, password },
      });
      if (res && res.success) {
        // Persist session in localStorage (consistent with auth.js EMSAuth module)
        const session = {
          token: res.data.token,
          username: res.data.user.username,
          name: res.data.user.full_name,
          role: res.data.user.role,
          loggedInAt: Date.now(),
        };
        localStorage.setItem('ems_session', JSON.stringify(session));
      }
      return res;
    },

    async logout() {
      try {
        await request('/auth/logout', { method: 'POST' });
      } finally {
        localStorage.removeItem('ems_session');
        window.location.href = 'login.html';
      }
    },

    async me() {
      return request('/auth/me');
    },

    async changePassword(currentPassword, newPassword) {
      return request('/auth/change-password', {
        method: 'PUT',
        body: { current_password: currentPassword, new_password: newPassword },
      });
    },
  };

  // ── Employees API ─────────────────────────────────────────────
  const Employees = {
    async list(params = {}) {
      const qs = new URLSearchParams(params).toString();
      return request(`/employees${qs ? '?' + qs : ''}`);
    },

    async get(id) {
      return request(`/employees/${id}`);
    },

    async create(data) {
      return request('/employees', { method: 'POST', body: data });
    },

    async update(id, data) {
      return request(`/employees/${id}`, { method: 'PUT', body: data });
    },

    async delete(id) {
      return request(`/employees/${id}`, { method: 'DELETE' });
    },

    async departments() {
      return request('/employees/departments');
    },
  };

  // ── Payroll API ───────────────────────────────────────────────
  const Payroll = {
    async getMonth(monthKey) {
      return request(`/payroll/${monthKey}`);
    },

    async getEmployeeHistory(employeeId, limit = 12) {
      return request(`/payroll/employee/${employeeId}?limit=${limit}`);
    },

    async upsert(monthKey, record) {
      return request(`/payroll/${monthKey}`, { method: 'POST', body: record });
    },

    async bulkUpsert(monthKey, records) {
      return request(`/payroll/${monthKey}/bulk`, {
        method: 'POST',
        body: { records },
      });
    },

    async delete(monthKey, employeeId) {
      return request(`/payroll/${monthKey}/${employeeId}`, { method: 'DELETE' });
    },

    async months() {
      return request('/payroll/months');
    },

    async summary() {
      return request('/payroll/summary');
    },

    async calculate(fields) {
      return request('/payroll/calculate', { method: 'POST', body: fields });
    },
  };

  // ── Reports API ───────────────────────────────────────────────
  const Reports = {
    async payrollSummary(limit = 12) {
      return request(`/reports/payroll-summary?limit=${limit}`);
    },

    async employeeYTD(employeeId, year) {
      const qs = year ? `?year=${year}` : '';
      return request(`/reports/employee-ytd/${employeeId}${qs}`);
    },

    async departmentSummary(monthKey) {
      return request(`/reports/department-summary/${monthKey}`);
    },

    async auditLog(params = {}) {
      const qs = new URLSearchParams(params).toString();
      return request(`/reports/audit-log${qs ? '?' + qs : ''}`);
    },
  };

  // ── Admin / Users API ─────────────────────────────────────────
  const Users = {
    async list() {
      return request('/users');
    },
    async get(id) {
      return request(`/users/${id}`);
    },
    async create(data) {
      return request('/users', { method: 'POST', body: data });
    },
    async update(id, data) {
      return request(`/users/${id}`, { method: 'PUT', body: data });
    },
    async delete(id) {
      return request(`/users/${id}`, { method: 'DELETE' });
    },
  };

  // ── Health Check ─────────────────────────────────────────────
  async function checkHealth() {
    const res = await fetch('http://localhost:3000/health');
    return res.ok;
  }

  // ── Public API ─────────────────────────────────────────────────
  return { Auth, Employees, Payroll, Reports, Users, checkHealth };
})();

// Expose to window for script access
window.EMS_API = EMS_API;
