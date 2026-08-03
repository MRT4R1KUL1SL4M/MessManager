/* ==========================================================================
   Mess Tracker - SQLite Database REST API Client
   ========================================================================== */

const API_BASE = '/api';

const MessAPI = {
  authToken: localStorage.getItem('MESS_AUTH_TOKEN') || null,

  isManagerLoggedIn() {
    return !!this.authToken;
  },

  async getSummary() {
    const res = await fetch(`${API_BASE}/summary`);
    return await res.json();
  },

  async getMeals(dateStr) {
    const res = await fetch(`${API_BASE}/meals?date=${dateStr}`);
    return await res.json();
  },

  async saveMeal(dateStr, memberId, lunch, dinner, extra = 0) {
    const res = await fetch(`${API_BASE}/meals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: dateStr, memberId, lunch, dinner, extra })
    });
    return await res.json();
  },

  async markAllMeals(dateStr, lunch, dinner) {
    const res = await fetch(`${API_BASE}/meals/mark-all`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: dateStr, lunch, dinner })
    });
    return await res.json();
  },

  async getExpenses() {
    const res = await fetch(`${API_BASE}/expenses`);
    return await res.json();
  },

  async addExpense(dateStr, item, amount, buyerId, note = '') {
    const res = await fetch(`${API_BASE}/expenses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: dateStr, item, amount, buyerId, note })
    });
    return await res.json();
  },

  async deleteExpense(id) {
    const res = await fetch(`${API_BASE}/expenses/${id}`, { method: 'DELETE' });
    return await res.json();
  },

  async getDeposits() {
    const res = await fetch(`${API_BASE}/deposits`);
    return await res.json();
  },

  async addDeposit(dateStr, memberId, amount, method = 'Cash', note = '') {
    const res = await fetch(`${API_BASE}/deposits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: dateStr, memberId, amount, method, note })
    });
    return await res.json();
  },

  async deleteDeposit(id) {
    const res = await fetch(`${API_BASE}/deposits/${id}`, { method: 'DELETE' });
    return await res.json();
  },

  async getMembers() {
    const res = await fetch(`${API_BASE}/members`);
    return await res.json();
  },

  async saveMember(memberData) {
    const res = await fetch(`${API_BASE}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(memberData)
    });
    return await res.json();
  },

  async deleteMember(id) {
    const res = await fetch(`${API_BASE}/members/${id}`, { method: 'DELETE' });
    return await res.json();
  },

  async loginManager(emailOrPin, password) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emailOrPin, password })
    });
    const data = await res.json();
    if (data.success && data.token) {
      this.authToken = data.token;
      localStorage.setItem('MESS_AUTH_TOKEN', data.token);
      return true;
    }
    return false;
  },

  logoutManager() {
    this.authToken = null;
    localStorage.removeItem('MESS_AUTH_TOKEN');
  }
};

window.messAPI = MessAPI;
