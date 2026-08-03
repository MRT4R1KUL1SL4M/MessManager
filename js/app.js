/* ==========================================================================
   Mess Tracker - Async Application Controller Script
   ========================================================================== */

class AppController {
  constructor() {
    this.currentTab = 'dashboard';
    this.activeMealDate = this.getTodayDateStr();
    this.activeInspectionDate = this.getTodayDateStr();
    this.editingMemberId = null;
    this.cachedMembers = [];
  }

  async init() {
    this.setupTheme();
    this.setupDatePickers();
    this.attachEventListeners();
    await this.render();
  }

  getTodayDateStr() {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  copyShareableLink() {
    const url = window.location.origin + window.location.pathname;
    navigator.clipboard.writeText(url).then(() => {
      this.showToast('Mess Portal Link copied to clipboard!', 'success');
    }).catch(() => {
      prompt('Copy your Mess Portal Link:', url);
    });
  }

  setupTheme() {
    const savedTheme = localStorage.getItem('MESS_THEME') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
  }

  toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('MESS_THEME', next);
  }

  setupDatePickers() {
    const mealDateInput = document.getElementById('mealDateInput');
    if (mealDateInput) {
      mealDateInput.value = this.activeMealDate;
    }

    const expDateInput = document.getElementById('expDate');
    if (expDateInput) {
      expDateInput.value = this.getTodayDateStr();
    }

    const depDateInput = document.getElementById('depDate');
    if (depDateInput) {
      depDateInput.value = this.getTodayDateStr();
    }

    const inspectDateInput = document.getElementById('inspectDateInput');
    if (inspectDateInput) {
      inspectDateInput.value = this.activeInspectionDate;
    }
  }

  attachEventListeners() {
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.addEventListener('click', (e) => {
        const targetTab = e.currentTarget.getAttribute('data-tab');
        this.switchTab(targetTab);
      });
    });

    const mealDateInput = document.getElementById('mealDateInput');
    if (mealDateInput) {
      mealDateInput.addEventListener('change', async (e) => {
        this.activeMealDate = e.target.value;
        await this.renderMealTab();
      });
    }

    const inspectDateInput = document.getElementById('inspectDateInput');
    if (inspectDateInput) {
      inspectDateInput.addEventListener('change', async (e) => {
        this.activeInspectionDate = e.target.value;
        await this.renderMemberViewTab();
      });
    }

    const managerLoginForm = document.getElementById('managerLoginForm');
    if (managerLoginForm) {
      managerLoginForm.addEventListener('submit', (e) => this.handleManagerLogin(e));
    }

    const addExpenseForm = document.getElementById('addExpenseForm');
    if (addExpenseForm) {
      addExpenseForm.addEventListener('submit', (e) => this.handleSaveExpense(e));
    }

    const addDepositForm = document.getElementById('addDepositForm');
    if (addDepositForm) {
      addDepositForm.addEventListener('submit', (e) => this.handleSaveDeposit(e));
    }

    const memberForm = document.getElementById('memberForm');
    if (memberForm) {
      memberForm.addEventListener('submit', (e) => this.handleSaveMember(e));
    }
  }

  openManagerLoginModal() {
    document.getElementById('managerLoginForm').reset();
    this.openModal('managerLoginModal');
    setTimeout(() => {
      const emailInput = document.getElementById('managerEmailInput');
      if (emailInput) emailInput.focus();
    }, 150);
  }

  async handleManagerLogin(e) {
    e.preventDefault();
    const email = document.getElementById('managerEmailInput').value;
    const password = document.getElementById('managerPinInput').value;

    const success = await window.messAPI.loginManager(email, password);

    if (success) {
      this.closeModal('managerLoginModal');
      await this.render();
      this.showToast('Manager authenticated!', 'success');
    } else {
      this.showToast('Incorrect Email or PIN (Default PIN: 1234)', 'danger');
    }
  }

  logoutManager() {
    window.messAPI.logoutManager();
    this.render();
    this.showToast('Logged out to Member (Read-Only) mode', 'info');
  }

  requireManagerAuth() {
    if (!window.messAPI.isManagerLoggedIn()) {
      this.showToast('Manager authentication required to edit data.', 'warning');
      this.openManagerLoginModal();
      return false;
    }
    return true;
  }

  async switchTab(tabId) {
    this.currentTab = tabId;
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
    });
    document.querySelectorAll('.tab-content').forEach(panel => {
      panel.classList.toggle('active', panel.id === `tab-${tabId}`);
    });
    await this.render();
  }

  async render() {
    const summary = await window.messAPI.getSummary();
    this.cachedMembers = await window.messAPI.getMembers();
    const isManager = window.messAPI.isManagerLoggedIn();

    // Render Auth Badge in Header
    const authStatusContainer = document.getElementById('authStatusContainer');
    if (authStatusContainer) {
      if (isManager) {
        authStatusContainer.innerHTML = `
          <span class="badge badge-success" style="font-size: 0.8rem; padding: 0.4rem 0.75rem;">
            <i class="fas fa-shield-alt"></i> Manager Mode Active
          </span>
          <button class="btn btn-secondary btn-sm" onclick="app.logoutManager()" title="Log out manager">
            <i class="fas fa-sign-out-alt"></i> Log Out
          </button>
        `;
      } else {
        authStatusContainer.innerHTML = `
          <span class="badge badge-secondary" style="font-size: 0.8rem; padding: 0.4rem 0.75rem;">
            <i class="fas fa-eye"></i> Member (Read-Only)
          </span>
          <button class="btn btn-primary btn-sm" onclick="app.openManagerLoginModal()">
            <i class="fas fa-key"></i> Manager Login
          </button>
        `;
      }
    }

    const statsContainer = document.getElementById('statsGrid');
    if (statsContainer) {
      statsContainer.innerHTML = Components.renderStatsCards(summary);
    }

    switch (this.currentTab) {
      case 'dashboard':
        this.renderDashboardTab(summary);
        break;
      case 'meals':
        await this.renderMealTab();
        break;
      case 'expenses':
        await this.renderExpenseTab();
        break;
      case 'deposits':
        await this.renderDepositTab();
        break;
      case 'members':
        await this.renderMembersTab();
        break;
      case 'member-view':
        await this.renderMemberViewTab(summary);
        break;
    }
  }

  renderDashboardTab(summary) {
    const container = document.getElementById('summaryTableContainer');
    if (container) {
      container.innerHTML = Components.renderMemberSummaryTable(summary);
    }
  }

  async renderMealTab() {
    const members = this.cachedMembers;
    const dailyMeals = await window.messAPI.getMeals(this.activeMealDate);
    const isManager = window.messAPI.isManagerLoggedIn();
    const container = document.getElementById('dailyMealMatrix');
    if (container) {
      container.innerHTML = Components.renderDailyMealMatrix(this.activeMealDate, members, dailyMeals, isManager);
    }
  }

  async renderExpenseTab() {
    const expenses = await window.messAPI.getExpenses();
    const members = this.cachedMembers;
    const isManager = window.messAPI.isManagerLoggedIn();
    const container = document.getElementById('expenseTableContainer');
    if (container) {
      container.innerHTML = Components.renderExpenseTable(expenses, members, isManager);
    }

    const buyerSelect = document.getElementById('expBuyer');
    if (buyerSelect) {
      buyerSelect.innerHTML = members.map(m => `
        <option value="${m.id}">${m.name}</option>
      `).join('');
    }
  }

  async renderDepositTab() {
    const deposits = await window.messAPI.getDeposits();
    const members = this.cachedMembers;
    const isManager = window.messAPI.isManagerLoggedIn();
    const container = document.getElementById('depositTableContainer');
    if (container) {
      container.innerHTML = Components.renderDepositTable(deposits, members, isManager);
    }

    const memberSelect = document.getElementById('depMember');
    if (memberSelect) {
      memberSelect.innerHTML = members.map(m => `
        <option value="${m.id}">${m.name}</option>
      `).join('');
    }
  }

  async renderMembersTab() {
    const members = this.cachedMembers;
    const isManager = window.messAPI.isManagerLoggedIn();
    const container = document.getElementById('memberRosterContainer');
    if (container) {
      container.innerHTML = Components.renderMemberRoster(members, isManager);
    }
  }

  async renderMemberViewTab(summary) {
    if (!summary) summary = await window.messAPI.getSummary();

    const dailyMeals = await window.messAPI.getMeals(this.activeInspectionDate);
    const expenses = await window.messAPI.getExpenses();
    const dayExpenses = expenses.filter(e => e.date === this.activeInspectionDate);
    
    let totalExp = 0;
    dayExpenses.forEach(e => totalExp += e.amount);

    let totalMeals = 0;
    Object.values(dailyMeals).forEach(m => {
      totalMeals += (m.lunch || 0) + (m.dinner || 0) + (m.extra || 0);
    });

    const dailyBreakdown = {
      date: this.activeInspectionDate,
      mealsMap: dailyMeals,
      expenses: dayExpenses,
      totalExpense: totalExp,
      totalMeals: totalMeals
    };

    const members = this.cachedMembers;

    const inspectionContainer = document.getElementById('dateInspectionContainer');
    if (inspectionContainer) {
      inspectionContainer.innerHTML = Components.renderDateInspection(dailyBreakdown, members);
    }

    const cardsContainer = document.getElementById('memberCardsGrid');
    if (cardsContainer) {
      if (!summary.memberStatements || summary.memberStatements.length === 0) {
        cardsContainer.innerHTML = `<p style="color: var(--text-muted);">No members found.</p>`;
        return;
      }

      cardsContainer.innerHTML = summary.memberStatements.map(m => `
        <div class="member-summary-card">
          <div class="member-card-head">
            <div style="display: flex; align-items: center; gap: 0.75rem;">
              <div class="member-avatar">${m.name.charAt(0)}</div>
              <div>
                <strong>${m.name}</strong>
                <div style="font-size: 0.75rem; color: var(--text-muted);">${m.phone || ''}</div>
              </div>
            </div>
            <span class="badge ${m.role === 'Manager' ? 'badge-accent' : 'badge-info'}">${m.role}</span>
          </div>

          <div class="member-details-rows">
            <div class="detail-row">
              <span class="label">Total Meals:</span>
              <span class="value">${m.mealsEaten}</span>
            </div>
            <div class="detail-row">
              <span class="label">Meal Cost (Rate ৳${summary.mealRate}):</span>
              <span class="value">${Components.formatCurrency(m.mealCost)}</span>
            </div>
            <div class="detail-row">
              <span class="label">Total Deposited:</span>
              <span class="value" style="color: var(--success);">${Components.formatCurrency(m.totalDeposited)}</span>
            </div>
          </div>

          <div class="balance-box ${m.status === 'REFUND' ? 'refund' : (m.status === 'DUE' ? 'due' : '')}">
            <span><strong>${m.status === 'REFUND' ? 'Refundable:' : (m.status === 'DUE' ? 'Amount Due:' : 'Status:')}</strong></span>
            <span style="font-size: 1.1rem; font-weight: 800;">
              ${m.status === 'CLEAR' ? 'Settled (৳0)' : Components.formatCurrency(m.amountDiff)}
            </span>
          </div>
        </div>
      `).join('');
    }
  }

  async setMemberLunch(memberId, val) {
    if (!this.requireManagerAuth()) return;
    const dailyMeals = await window.messAPI.getMeals(this.activeMealDate);
    const existing = dailyMeals[memberId] || { lunch: 0, dinner: 0, extra: 0 };
    await window.messAPI.saveMeal(this.activeMealDate, memberId, val, existing.dinner, existing.extra);
    await this.renderMealTab();
    await this.renderStatsOnly();
  }

  async setMemberDinner(memberId, val) {
    if (!this.requireManagerAuth()) return;
    const dailyMeals = await window.messAPI.getMeals(this.activeMealDate);
    const existing = dailyMeals[memberId] || { lunch: 0, dinner: 0, extra: 0 };
    await window.messAPI.saveMeal(this.activeMealDate, memberId, existing.lunch, val, existing.extra);
    await this.renderMealTab();
    await this.renderStatsOnly();
  }

  async setMemberExtra(memberId, val) {
    if (!this.requireManagerAuth()) return;
    const dailyMeals = await window.messAPI.getMeals(this.activeMealDate);
    const existing = dailyMeals[memberId] || { lunch: 0, dinner: 0, extra: 0 };
    await window.messAPI.saveMeal(this.activeMealDate, memberId, existing.lunch, existing.dinner, val);
    await this.renderMealTab();
    await this.renderStatsOnly();
  }

  async quickMarkAll(lunchVal, dinnerVal) {
    if (!this.requireManagerAuth()) return;
    await window.messAPI.markAllMeals(this.activeMealDate, lunchVal, dinnerVal);
    await this.renderMealTab();
    await this.renderStatsOnly();
    this.showToast(`Updated for ${this.activeMealDate}`, 'success');
  }

  async renderStatsOnly() {
    const summary = await window.messAPI.getSummary();
    const statsContainer = document.getElementById('statsGrid');
    if (statsContainer) {
      statsContainer.innerHTML = Components.renderStatsCards(summary);
    }
  }

  async saveAllDailyMeals() {
    if (!this.requireManagerAuth()) return;
    await this.render();
    this.showToast(`Meals for ${this.activeMealDate} saved`, 'success');
  }

  openAddExpenseModal() {
    if (!this.requireManagerAuth()) return;
    this.openModal('addExpenseModal');
  }

  async handleSaveExpense(e) {
    e.preventDefault();
    if (!this.requireManagerAuth()) return;

    const date = document.getElementById('expDate').value;
    const item = document.getElementById('expItem').value;
    const amount = document.getElementById('expAmount').value;
    const buyerId = document.getElementById('expBuyer').value;
    const note = document.getElementById('expNote').value;

    if (!item || !amount || !buyerId) {
      this.showToast('Please enter item details, cost, and purchaser', 'warning');
      return;
    }

    await window.messAPI.addExpense(date, item, amount, buyerId, note);
    this.closeModal('addExpenseModal');
    document.getElementById('addExpenseForm').reset();
    this.setupDatePickers();
    await this.render();
    this.showToast('Expense saved', 'success');
  }

  async deleteExpense(id) {
    if (!this.requireManagerAuth()) return;
    if (confirm('Delete this expense?')) {
      await window.messAPI.deleteExpense(id);
      await this.render();
      this.showToast('Expense deleted', 'success');
    }
  }

  openAddDepositModal() {
    if (!this.requireManagerAuth()) return;
    this.openModal('addDepositModal');
  }

  async handleSaveDeposit(e) {
    e.preventDefault();
    if (!this.requireManagerAuth()) return;

    const date = document.getElementById('depDate').value;
    const memberId = document.getElementById('depMember').value;
    const amount = document.getElementById('depAmount').value;
    const method = document.getElementById('depMethod').value;
    const note = document.getElementById('depNote').value;

    if (!memberId || !amount) {
      this.showToast('Please select a member and enter amount', 'warning');
      return;
    }

    await window.messAPI.addDeposit(date, memberId, amount, method, note);
    this.closeModal('addDepositModal');
    document.getElementById('addDepositForm').reset();
    this.setupDatePickers();
    await this.render();
    this.showToast('Payment saved', 'success');
  }

  async deleteDeposit(id) {
    if (!this.requireManagerAuth()) return;
    if (confirm('Delete this payment?')) {
      await window.messAPI.deleteDeposit(id);
      await this.render();
      this.showToast('Payment deleted', 'success');
    }
  }

  openAddMemberModal() {
    if (!this.requireManagerAuth()) return;
    this.editingMemberId = null;
    document.getElementById('memberModalTitle').textContent = 'Add New Member';
    document.getElementById('memberForm').reset();
    this.openModal('memberModal');
  }

  openEditMemberModal(id) {
    if (!this.requireManagerAuth()) return;
    const member = this.cachedMembers.find(m => m.id === id);
    if (!member) return;

    this.editingMemberId = id;
    document.getElementById('memberModalTitle').textContent = 'Edit Member Information';
    document.getElementById('memberName').value = member.name;
    document.getElementById('memberPhone').value = member.phone || '';
    document.getElementById('memberRole').value = member.role || 'Member';
    this.openModal('memberModal');
  }

  async handleSaveMember(e) {
    e.preventDefault();
    if (!this.requireManagerAuth()) return;

    const name = document.getElementById('memberName').value;
    const phone = document.getElementById('memberPhone').value;
    const role = document.getElementById('memberRole').value;

    if (!name) {
      this.showToast('Name is required', 'warning');
      return;
    }

    await window.messAPI.saveMember({
      id: this.editingMemberId,
      name,
      phone,
      role
    });

    this.closeModal('memberModal');
    await this.render();
    this.showToast('Member saved', 'success');
  }

  async deleteMember(id) {
    if (!this.requireManagerAuth()) return;
    if (confirm('Delete this member?')) {
      await window.messAPI.deleteMember(id);
      await this.render();
      this.showToast('Member deleted', 'success');
    }
  }

  printReport() {
    window.print();
  }

  openModal(id) {
    const backdrop = document.getElementById(id);
    if (backdrop) backdrop.classList.add('active');
  }

  closeModal(id) {
    const backdrop = document.getElementById(id);
    if (backdrop) backdrop.classList.remove('active');
  }

  showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let icon = 'fa-info-circle';
    if (type === 'success') icon = 'fa-check-circle';
    if (type === 'danger') icon = 'fa-exclamation-circle';
    if (type === 'warning') icon = 'fa-exclamation-triangle';

    toast.innerHTML = `
      <i class="fas ${icon}"></i>
      <span>${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.app = new AppController();
  window.app.init();
});
