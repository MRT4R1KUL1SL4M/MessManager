/* ==========================================================================
   Mess Tracker - Premium Components Renderer (Highlighted Totals, Clean Cards)
   ========================================================================== */

const Components = {
  formatCurrency(num) {
    return '৳' + Number(num || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  },

  // Render Top Stats Cards (Formulas removed, Totals Bold & Highlighted)
  renderStatsCards(summary) {
    return `
      <div class="stat-card">
        <div class="stat-icon expense">
          <i class="fas fa-shopping-basket"></i>
        </div>
        <div class="stat-info">
          <h3>Total Grocery Expense</h3>
          <div class="stat-value expense-highlight">${this.formatCurrency(summary.totalBazarExpense)}</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon meals">
          <i class="fas fa-utensils"></i>
        </div>
        <div class="stat-info">
          <h3>Total Meals</h3>
          <div class="stat-value meals-highlight">${summary.totalMeals} Meals</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon rate">
          <i class="fas fa-calculator"></i>
        </div>
        <div class="stat-info">
          <h3>Meal Rate</h3>
          <div class="stat-value rate-highlight">${this.formatCurrency(summary.mealRate)}</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon deposit">
          <i class="fas fa-wallet"></i>
        </div>
        <div class="stat-info">
          <h3>Total Deposits</h3>
          <div class="stat-value deposit-highlight">${this.formatCurrency(summary.totalDeposits)}</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon cash">
          <i class="fas fa-coins"></i>
        </div>
        <div class="stat-info">
          <h3>Manager Cash</h3>
          <div class="stat-value ${summary.managerCashInHand >= 0 ? 'cash-positive-highlight' : 'cash-negative-highlight'}">
            ${this.formatCurrency(summary.managerCashInHand)}
          </div>
        </div>
      </div>
    `;
  },

  renderMemberSummaryTable(summary) {
    if (!summary.memberStatements || summary.memberStatements.length === 0) {
      return `
        <div style="text-align: center; padding: 2rem; color: var(--text-secondary);">
          <i class="fas fa-users" style="font-size: 2rem; opacity: 0.4; margin-bottom: 0.5rem;"></i>
          <p>No members added yet.</p>
        </div>
      `;
    }

    const rows = summary.memberStatements.map(m => {
      let statusBadge = '';
      if (m.status === 'REFUND') {
        statusBadge = `<span class="badge badge-success badge-lg"><i class="fas fa-arrow-down"></i> Refund: ${this.formatCurrency(m.amountDiff)}</span>`;
      } else if (m.status === 'DUE') {
        statusBadge = `<span class="badge badge-danger badge-lg"><i class="fas fa-arrow-up"></i> Due: ${this.formatCurrency(m.amountDiff)}</span>`;
      } else {
        statusBadge = `<span class="badge badge-secondary badge-lg"><i class="fas fa-check"></i> Settled (৳0)</span>`;
      }

      return `
        <tr>
          <td>
            <strong class="member-name-bold">${m.name}</strong>
            ${m.role === 'Manager' ? '<span class="badge badge-accent" style="margin-left: 0.4rem; font-size: 0.7rem;">Manager</span>' : ''}
            <div style="font-size: 0.75rem; color: var(--text-muted);">${m.phone || ''}</div>
          </td>
          <td><strong class="highlight-text-meals">${m.mealsEaten}</strong> meals</td>
          <td><strong class="highlight-text-rate">${this.formatCurrency(summary.mealRate)}</strong></td>
          <td><strong class="highlight-text-cost">${this.formatCurrency(m.mealCost)}</strong></td>
          <td><strong class="highlight-text-deposit">${this.formatCurrency(m.totalDeposited)}</strong></td>
          <td>${statusBadge}</td>
        </tr>
      `;
    }).join('');

    return `
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Member Name</th>
              <th>Total Meals</th>
              <th>Meal Rate</th>
              <th>Total Meal Cost</th>
              <th>Total Deposited</th>
              <th>Final Balance</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
          <tfoot>
            <tr class="table-summary-row">
              <th><strong class="grand-total-label">TOTAL SUMMARY:</strong></th>
              <th><strong class="grand-total-val meals-val">${summary.totalMeals} meals</strong></th>
              <th><strong class="grand-total-val rate-val">${this.formatCurrency(summary.mealRate)}</strong></th>
              <th><strong class="grand-total-val cost-val">${this.formatCurrency(summary.totalBazarExpense)}</strong></th>
              <th><strong class="grand-total-val deposit-val">${this.formatCurrency(summary.totalDeposits)}</strong></th>
              <th><strong class="grand-total-val cash-val ${summary.managerCashInHand >= 0 ? 'pos' : 'neg'}">Cash: ${this.formatCurrency(summary.managerCashInHand)}</strong></th>
            </tr>
          </tfoot>
        </table>
      </div>
    `;
  },

  renderDailyMealMatrix(dateStr, members, dailyMeals, isManager) {
    if (members.length === 0) {
      return `
        <div style="text-align: center; padding: 2rem; color: var(--text-secondary);">
          <p>Please add members first.</p>
        </div>
      `;
    }

    const cards = members.map(m => {
      const entry = dailyMeals[m.id] || { lunch: 0, dinner: 0, extra: 0 };
      const lunchVal = entry.lunch === 1 ? 1 : 0;
      const dinnerVal = entry.dinner === 1 ? 1 : 0;
      const extraVal = Math.min(5, Math.max(0, entry.extra || 0));
      const totalMeal = lunchVal + dinnerVal + extraVal;

      return `
        <div class="member-meal-card" data-member-id="${m.id}">
          <div class="member-name">
            <span class="member-name-bold">${m.name}</span>
            <span class="badge badge-info badge-lg" id="total-meal-badge-${m.id}">
              ${totalMeal} ${totalMeal === 1 ? 'Meal' : 'Meals'}
            </span>
          </div>

          <div class="meal-inputs-row">
            <!-- Lunch (0 or 1) -->
            <div class="meal-input-box">
              <span><i class="fas fa-sun" style="color: var(--warning);"></i> Lunch</span>
              <div class="pill-toggle-group">
                <button type="button" class="pill-btn ${lunchVal === 0 ? 'active-zero' : ''}" onclick="app.setMemberLunch('${m.id}', 0)">0</button>
                <button type="button" class="pill-btn ${lunchVal === 1 ? 'active-one' : ''}" onclick="app.setMemberLunch('${m.id}', 1)">1</button>
              </div>
            </div>

            <!-- Dinner (0 or 1) -->
            <div class="meal-input-box">
              <span><i class="fas fa-moon" style="color: var(--accent-primary);"></i> Dinner</span>
              <div class="pill-toggle-group">
                <button type="button" class="pill-btn ${dinnerVal === 0 ? 'active-zero' : ''}" onclick="app.setMemberDinner('${m.id}', 0)">0</button>
                <button type="button" class="pill-btn ${dinnerVal === 1 ? 'active-one' : ''}" onclick="app.setMemberDinner('${m.id}', 1)">1</button>
              </div>
            </div>
          </div>

          <!-- Extra Meals (0 to 5) -->
          <div class="meal-input-box" style="margin-top: 0.25rem;">
            <span><i class="fas fa-utensils" style="color: var(--info);"></i> Extra Meals (0 - 5)</span>
            <div class="extra-selector-row">
              ${[0, 1, 2, 3, 4, 5].map(num => `
                <button type="button" class="extra-pill-btn ${extraVal === num ? 'active' : ''}" onclick="app.setMemberExtra('${m.id}', ${num})">
                  ${num}
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      `;
    }).join('');

    const quickActionBar = isManager ? `
      <div class="quick-action-bar" style="margin-bottom: 1.25rem; display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: center; background: var(--bg-card); padding: 0.75rem 1rem; border-radius: var(--radius-md); border: 1px solid var(--border-color);">
        <span style="font-size: 0.88rem; font-weight: 700; color: var(--text-primary);">Manager Quick Actions (${dateStr}):</span>
        <button class="btn btn-secondary btn-sm" onclick="app.quickMarkAll(1, 1)">
          <i class="fas fa-check-double"></i> Mark All (1 Lunch & 1 Dinner)
        </button>
        <button class="btn btn-secondary btn-sm" onclick="app.quickMarkAll(0, 0)">
          <i class="fas fa-times-circle"></i> Clear All (0 Lunch & 0 Dinner)
        </button>
      </div>
    ` : `
      <div class="read-only-banner" style="margin-bottom: 1.25rem; background: var(--accent-light); padding: 0.75rem 1rem; border-radius: var(--radius-md); border: 1px solid var(--accent-primary); display: flex; justify-content: space-between; align-items: center;">
        <span style="font-size: 0.85rem; color: var(--text-primary);"><i class="fas fa-lock" style="color: var(--accent-primary);"></i> <strong>View-Only Mode</strong>: Members can view meals log. Manager login required to make changes.</span>
        <button class="btn btn-primary btn-sm" onclick="app.openManagerLoginModal()">
          <i class="fas fa-key"></i> Manager Login
        </button>
      </div>
    `;

    return `
      ${quickActionBar}
      <div class="meal-card-list">
        ${cards}
      </div>
    `;
  },

  renderExpenseTable(expenses, members, isManager) {
    if (!expenses || expenses.length === 0) {
      return `
        <div style="text-align: center; padding: 2rem; color: var(--text-secondary);">
          <i class="fas fa-receipt" style="font-size: 2rem; opacity: 0.4; margin-bottom: 0.5rem;"></i>
          <p>No grocery expenses added for this month yet.</p>
        </div>
      `;
    }

    const memberMap = {};
    members.forEach(m => memberMap[m.id] = m.name);

    let grandTotal = 0;
    const rows = expenses.map(exp => {
      grandTotal += exp.amount;
      const buyerName = memberMap[exp.buyerId] || 'Unknown';
      const actionCell = isManager ? `
        <button class="btn btn-danger btn-sm" onclick="app.deleteExpense('${exp.id}')">
          <i class="fas fa-trash"></i>
        </button>
      ` : `
        <span style="color: var(--text-muted); font-size: 0.8rem;"><i class="fas fa-lock"></i> Protected</span>
      `;

      return `
        <tr>
          <td><strong>${exp.date}</strong></td>
          <td>${exp.item}</td>
          <td><strong style="color: var(--danger); font-size: 0.95rem;">${this.formatCurrency(exp.amount)}</strong></td>
          <td><span class="badge badge-info">${buyerName}</span></td>
          <td>${exp.note || '-'}</td>
          <td>${actionCell}</td>
        </tr>
      `;
    }).join('');

    return `
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Grocery Items Bought</th>
              <th>Cost (৳)</th>
              <th>Purchased By</th>
              <th>Note</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
          <tfoot>
            <tr class="table-summary-row">
              <th colspan="2"><strong class="grand-total-label">TOTAL GROCERY EXPENSE:</strong></th>
              <th style="color: var(--danger); font-size: 1.15rem; font-weight: 800;">${this.formatCurrency(grandTotal)}</th>
              <th colspan="3"></th>
            </tr>
          </tfoot>
        </table>
      </div>
    `;
  },

  renderDepositTable(deposits, members, isManager) {
    if (!deposits || deposits.length === 0) {
      return `
        <div style="text-align: center; padding: 2rem; color: var(--text-secondary);">
          <i class="fas fa-hand-holding-usd" style="font-size: 2rem; opacity: 0.4; margin-bottom: 0.5rem;"></i>
          <p>No member payments recorded yet.</p>
        </div>
      `;
    }

    const memberMap = {};
    members.forEach(m => memberMap[m.id] = m.name);

    let totalDeposit = 0;
    const rows = deposits.map(dep => {
      totalDeposit += dep.amount;
      const memberName = memberMap[dep.memberId] || 'Unknown';
      const actionCell = isManager ? `
        <button class="btn btn-danger btn-sm" onclick="app.deleteDeposit('${dep.id}')">
          <i class="fas fa-trash"></i>
        </button>
      ` : `
        <span style="color: var(--text-muted); font-size: 0.8rem;"><i class="fas fa-lock"></i> Protected</span>
      `;

      return `
        <tr>
          <td><strong>${dep.date}</strong></td>
          <td><strong>${memberName}</strong></td>
          <td><strong style="color: var(--success); font-size: 0.95rem;">${this.formatCurrency(dep.amount)}</strong></td>
          <td><span class="badge badge-accent">${dep.method || 'Cash'}</span></td>
          <td>${dep.note || '-'}</td>
          <td>${actionCell}</td>
        </tr>
      `;
    }).join('');

    return `
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Member Name</th>
              <th>Amount Paid (৳)</th>
              <th>Payment Mode</th>
              <th>Note</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
          <tfoot>
            <tr class="table-summary-row">
              <th colspan="2"><strong class="grand-total-label">TOTAL COLLECTED DEPOSITS:</strong></th>
              <th style="color: var(--success); font-size: 1.15rem; font-weight: 800;">${this.formatCurrency(totalDeposit)}</th>
              <th colspan="3"></th>
            </tr>
          </tfoot>
        </table>
      </div>
    `;
  },

  renderMemberRoster(members, isManager) {
    if (!members || members.length === 0) {
      return `
        <div style="text-align: center; padding: 2rem; color: var(--text-secondary);">
          <p>No members found.</p>
        </div>
      `;
    }

    const rows = members.map(m => {
      const actionCell = isManager ? `
        <button class="btn btn-secondary btn-sm" onclick="app.openEditMemberModal('${m.id}')">
          <i class="fas fa-edit"></i> Edit
        </button>
        <button class="btn btn-danger btn-sm" onclick="app.deleteMember('${m.id}')">
          <i class="fas fa-trash"></i> Delete
        </button>
      ` : `
        <span style="color: var(--text-muted); font-size: 0.8rem;"><i class="fas fa-lock"></i> Protected</span>
      `;

      return `
        <tr>
          <td><strong class="member-name-bold">${m.name}</strong></td>
          <td>${m.phone || '-'}</td>
          <td><span class="badge ${m.role === 'Manager' ? 'badge-accent' : 'badge-info'}">${m.role}</span></td>
          <td>${actionCell}</td>
        </tr>
      `;
    }).join('');

    return `
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Member Name</th>
              <th>Phone Number</th>
              <th>Role</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>
    `;
  },

  renderDateInspection(dailyBreakdown, members) {
    const memberMap = {};
    members.forEach(m => memberMap[m.id] = m.name);

    let expenseHtml = '';
    if (!dailyBreakdown.expenses || dailyBreakdown.expenses.length === 0) {
      expenseHtml = `<p style="color: var(--text-muted); font-size: 0.9rem;">No grocery purchases logged for this date.</p>`;
    } else {
      const items = dailyBreakdown.expenses.map(e => `
        <li style="margin-bottom: 0.5rem; display: flex; justify-content: space-between; align-items: center; background: var(--bg-card); padding: 0.6rem 0.85rem; border-radius: var(--radius-sm); border: 1px solid var(--border-color);">
          <span><i class="fas fa-shopping-cart" style="color: var(--accent-primary); margin-right: 0.4rem;"></i> ${e.item} <small style="color: var(--text-muted);">(${memberMap[e.buyerId] || 'Member'})</small></span>
          <strong style="color: var(--danger); font-size: 1rem;">${this.formatCurrency(e.amount)}</strong>
        </li>
      `).join('');
      expenseHtml = `<ul style="list-style: none; padding: 0; display: flex; flex-direction: column; gap: 0.4rem;">${items}</ul>`;
    }

    let mealRows = '';
    if (Object.keys(dailyBreakdown.mealsMap).length === 0) {
      mealRows = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">No meal entries recorded for this date.</td></tr>`;
    } else {
      mealRows = members.map(m => {
        const e = dailyBreakdown.mealsMap[m.id] || { lunch: 0, dinner: 0, extra: 0 };
        const total = (e.lunch || 0) + (e.dinner || 0) + (e.extra || 0);
        return `
          <tr>
            <td><strong class="member-name-bold">${m.name}</strong></td>
            <td>${e.lunch}</td>
            <td>${e.dinner}</td>
            <td>${e.extra || 0}</td>
            <td><strong class="highlight-text-meals">${total}</strong></td>
          </tr>
        `;
      }).join('');
    }

    return `
      <div class="form-row" style="margin-bottom: 1.5rem;">
        <div class="content-card" style="margin-bottom: 0;">
          <div class="card-header">
            <h3 class="card-title"><i class="fas fa-shopping-basket"></i> Grocery Expenses on ${dailyBreakdown.date}</h3>
            <span class="badge badge-danger badge-lg" style="font-size: 0.95rem;">Total: ${this.formatCurrency(dailyBreakdown.totalExpense)}</span>
          </div>
          ${expenseHtml}
        </div>

        <div class="content-card" style="margin-bottom: 0;">
          <div class="card-header">
            <h3 class="card-title"><i class="fas fa-utensils"></i> Meal Log on ${dailyBreakdown.date}</h3>
            <span class="badge badge-info badge-lg" style="font-size: 0.95rem;">Total: ${dailyBreakdown.totalMeals} Meals</span>
          </div>
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Lunch</th>
                  <th>Dinner</th>
                  <th>Extra</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                ${mealRows}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }
};
