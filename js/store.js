/* ==========================================================================
   Mess Tracker SaaS - URL Link Routing & Multi-Mess Store
   ========================================================================== */

const MULTI_MESS_INDEX_KEY = 'SAAS_MESS_REGISTRY_V2';
const ACTIVE_MESS_CODE_KEY = 'SAAS_ACTIVE_MESS_CODE_V2';

class MultiMessStore {
  constructor() {
    this.messRegistry = this.loadRegistry();
    this.isManagerLoggedIn = false;
    
    // Seed initial default mess if registry is completely empty
    if (Object.keys(this.messRegistry).length === 0) {
      this.registerNewMess('Sunrise Bachelor Mess', 'manager@sunrisemess.com', '1234', 'SUNRISE-101');
    }

    this.activeMessCode = this.detectMessCodeFromURL() || this.loadActiveMessCode();
  }

  // Detect Mess Code from URL Hash (e.g. #mess=SUNRISE-101 or ?mess=SUNRISE-101)
  detectMessCodeFromURL() {
    try {
      const hash = window.location.hash;
      if (hash && hash.includes('mess=')) {
        const code = hash.split('mess=')[1].split('&')[0].trim().toUpperCase();
        if (this.messRegistry[code]) return code;
      }
      const search = new URLSearchParams(window.location.search);
      const queryCode = search.get('mess');
      if (queryCode && this.messRegistry[queryCode.toUpperCase()]) {
        return queryCode.toUpperCase();
      }
    } catch (e) {
      console.error('URL parse error', e);
    }
    return null;
  }

  // Generate Unique Shareable URL for Members
  getShareableMessLink(code = this.activeMessCode) {
    const origin = window.location.origin + window.location.pathname;
    return `${origin}#mess=${code}`;
  }

  loadRegistry() {
    try {
      const stored = localStorage.getItem(MULTI_MESS_INDEX_KEY);
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.error('Failed to load mess registry', e);
    }
    return {};
  }

  saveRegistry() {
    try {
      localStorage.setItem(MULTI_MESS_INDEX_KEY, JSON.stringify(this.messRegistry));
    } catch (e) {
      console.error('Failed to save mess registry', e);
    }
  }

  loadActiveMessCode() {
    return localStorage.getItem(ACTIVE_MESS_CODE_KEY) || 'SUNRISE-101';
  }

  setActiveMessCode(code) {
    if (this.messRegistry[code]) {
      this.activeMessCode = code;
      localStorage.setItem(ACTIVE_MESS_CODE_KEY, code);
      window.location.hash = `mess=${code}`;
      this.isManagerLoggedIn = false; // Reset auth on switch
      return true;
    }
    return false;
  }

  // Register New Mess (First-Time Manager Signup with Gmail + Password)
  registerNewMess(messName, managerEmail, password, customCode = null) {
    const code = customCode || 'MESS-' + Math.floor(1000 + Math.random() * 9000);
    const activeMonthKey = '2026-08';

    const newMessData = {
      messCode: code,
      messName: messName,
      managerEmail: managerEmail.trim().toLowerCase(),
      managerPassword: password.trim(),
      activeMonth: activeMonthKey,
      months: {
        '2026-08': {
          label: 'August 2026',
          managerId: 'm1',
          managerPin: password,
          isPinConfigured: true,
          members: [
            { id: 'm1', name: 'Shakil Hossain', phone: '01712345678', role: 'Manager' },
            { id: 'm2', name: 'Fahim Rahman', phone: '01812345679', role: 'Member' },
            { id: 'm3', name: 'Tanvir Ahmed', phone: '01912345680', role: 'Member' },
            { id: 'm4', name: 'Naimur Rashid', phone: '01612345681', role: 'Member' },
            { id: 'm5', name: 'Farhan Ishraq', phone: '01512345682', role: 'Member' }
          ],
          meals: {
            '2026-08-01': {
              'm1': { lunch: 1, dinner: 1, extra: 0 },
              'm2': { lunch: 1, dinner: 1, extra: 0 },
              'm3': { lunch: 1, dinner: 0, extra: 0 },
              'm4': { lunch: 1, dinner: 1, extra: 1 },
              'm5': { lunch: 0, dinner: 1, extra: 0 }
            },
            '2026-08-02': {
              'm1': { lunch: 1, dinner: 1, extra: 0 },
              'm2': { lunch: 1, dinner: 1, extra: 0 },
              'm3': { lunch: 1, dinner: 1, extra: 0 },
              'm4': { lunch: 1, dinner: 1, extra: 2 },
              'm5': { lunch: 1, dinner: 1, extra: 0 }
            }
          },
          expenses: [
            { id: 'exp-1', date: '2026-08-01', item: 'Miniket Rice 25kg (৳1750), Soybean Oil 3L (৳540), Salt (৳42)', amount: 2332, buyerId: 'm1', note: 'Monthly groceries' },
            { id: 'exp-2', date: '2026-08-01', item: 'Broiler Chicken 2.5kg (৳475), Rui Fish 1.8kg (৳580), Onion & Ginger (৳180)', amount: 1235, buyerId: 'm2', note: 'Karwan Bazar purchase' }
          ],
          deposits: [
            { id: 'dep-1', date: '2026-08-01', memberId: 'm1', amount: 3500, method: 'Cash', note: 'Manager Fund' },
            { id: 'dep-2', date: '2026-08-01', memberId: 'm2', amount: 3000, method: 'bKash', note: 'Advance payment' },
            { id: 'dep-3', date: '2026-08-01', memberId: 'm3', amount: 2500, method: 'Nagad', note: 'First instalment' }
          ]
        }
      }
    };

    this.messRegistry[code] = newMessData;
    this.saveRegistry();
    this.setActiveMessCode(code);
    this.isManagerLoggedIn = true;
    return code;
  }

  getCurrentMess() {
    if (!this.messRegistry[this.activeMessCode]) {
      const keys = Object.keys(this.messRegistry);
      if (keys.length > 0) this.activeMessCode = keys[0];
    }
    return this.messRegistry[this.activeMessCode];
  }

  saveCurrentMess() {
    this.saveRegistry();
  }

  // Flexible Login via Manager Email OR Passcode
  verifyManagerLogin(emailOrPass, password = null) {
    const currentMess = this.getCurrentMess();
    if (!currentMess) return false;

    const monthData = this.getActiveMonthData();
    const input = (emailOrPass || '').trim().toLowerCase();
    const passInput = (password || emailOrPass || '').trim();

    // 1. Check Manager Gmail/Email match
    const isEmailMatch = (input === currentMess.managerEmail) && (passInput === currentMess.managerPassword || passInput === monthData.managerPin);
    
    // 2. Check Passcode/PIN match
    const isPinMatch = passInput === currentMess.managerPassword || passInput === monthData.managerPin || input === currentMess.managerPassword;

    if (isEmailMatch || isPinMatch) {
      this.isManagerLoggedIn = true;
      return true;
    }
    return false;
  }

  logoutManager() {
    this.isManagerLoggedIn = false;
  }

  getActiveMonthKey() {
    const currentMess = this.getCurrentMess();
    return currentMess ? currentMess.activeMonth : '2026-08';
  }

  setActiveMonthKey(monthKey) {
    const currentMess = this.getCurrentMess();
    if (!currentMess) return;

    if (!currentMess.months[monthKey]) {
      this.createMonth(monthKey);
    }
    currentMess.activeMonth = monthKey;
    this.isManagerLoggedIn = false;
    this.saveCurrentMess();
  }

  createMonth(monthKey) {
    const currentMess = this.getCurrentMess();
    if (!currentMess || currentMess.months[monthKey]) return;

    const [year, month] = monthKey.split('-');
    const dateObj = new Date(year, parseInt(month) - 1, 1);
    const monthName = dateObj.toLocaleString('en-US', { month: 'long' });
    const label = `${monthName} ${year}`;

    const currentActive = this.getActiveMonthData();
    const existingMembers = currentActive ? JSON.parse(JSON.stringify(currentActive.members)) : [];

    currentMess.months[monthKey] = {
      label,
      managerId: '',
      managerPin: currentMess.managerPassword,
      isPinConfigured: true,
      members: existingMembers,
      meals: {},
      expenses: [],
      deposits: []
    };
    this.saveCurrentMess();
  }

  getActiveMonthData() {
    const currentMess = this.getCurrentMess();
    const key = this.getActiveMonthKey();
    if (!currentMess.months[key]) {
      this.createMonth(key);
    }
    return currentMess.months[key];
  }

  getMembers() {
    return this.getActiveMonthData().members;
  }

  addMember(name, phone = '', role = 'Member') {
    if (!this.isManagerLoggedIn) return null;
    const month = this.getActiveMonthData();
    const id = 'm_' + Date.now();
    month.members.push({ id, name, phone, role });
    this.saveCurrentMess();
    return id;
  }

  updateMember(id, name, phone, role) {
    if (!this.isManagerLoggedIn) return;
    const month = this.getActiveMonthData();
    const member = month.members.find(m => m.id === id);
    if (member) {
      member.name = name;
      member.phone = phone;
      member.role = role;
      this.saveCurrentMess();
    }
  }

  deleteMember(id) {
    if (!this.isManagerLoggedIn) return;
    const month = this.getActiveMonthData();
    month.members = month.members.filter(m => m.id !== id);
    this.saveCurrentMess();
  }

  setMemberMeal(dateStr, memberId, lunch, dinner, extra = 0) {
    if (!this.isManagerLoggedIn) return;
    const month = this.getActiveMonthData();
    if (!month.meals[dateStr]) {
      month.meals[dateStr] = {};
    }
    month.meals[dateStr][memberId] = {
      lunch: parseInt(lunch) === 1 ? 1 : 0,
      dinner: parseInt(dinner) === 1 ? 1 : 0,
      extra: Math.min(5, Math.max(0, parseInt(extra) || 0))
    };
    this.saveCurrentMess();
  }

  markAllMembersMeals(dateStr, lunchVal, dinnerVal) {
    if (!this.isManagerLoggedIn) return;
    const members = this.getMembers();
    const month = this.getActiveMonthData();
    if (!month.meals[dateStr]) {
      month.meals[dateStr] = {};
    }
    members.forEach(m => {
      const existingExtra = month.meals[dateStr][m.id]?.extra || 0;
      month.meals[dateStr][m.id] = {
        lunch: lunchVal,
        dinner: dinnerVal,
        extra: existingExtra
      };
    });
    this.saveCurrentMess();
  }

  getDailyMeals(dateStr) {
    const month = this.getActiveMonthData();
    return month.meals[dateStr] || {};
  }

  addExpense(dateStr, item, amount, buyerId, note = '') {
    if (!this.isManagerLoggedIn) return null;
    const month = this.getActiveMonthData();
    const expense = {
      id: 'exp_' + Date.now(),
      date: dateStr,
      item,
      amount: parseFloat(amount) || 0,
      buyerId,
      note
    };
    month.expenses.push(expense);
    this.saveCurrentMess();
    return expense;
  }

  deleteExpense(id) {
    if (!this.isManagerLoggedIn) return;
    const month = this.getActiveMonthData();
    month.expenses = month.expenses.filter(e => e.id !== id);
    this.saveCurrentMess();
  }

  addDeposit(dateStr, memberId, amount, method = 'Cash', note = '') {
    if (!this.isManagerLoggedIn) return null;
    const month = this.getActiveMonthData();
    const deposit = {
      id: 'dep_' + Date.now(),
      date: dateStr,
      memberId,
      amount: parseFloat(amount) || 0,
      method,
      note
    };
    month.deposits.push(deposit);
    this.saveCurrentMess();
    return deposit;
  }

  deleteDeposit(id) {
    if (!this.isManagerLoggedIn) return;
    const month = this.getActiveMonthData();
    month.deposits = month.deposits.filter(d => d.id !== id);
    this.saveCurrentMess();
  }

  calculateMonthSummary() {
    const currentMess = this.getCurrentMess();
    const monthData = this.getActiveMonthData();
    const members = monthData.members || [];
    
    let totalBazarExpense = 0;
    (monthData.expenses || []).forEach(exp => {
      totalBazarExpense += (exp.amount || 0);
    });

    let totalMeals = 0;
    const memberMealsMap = {};
    members.forEach(m => {
      memberMealsMap[m.id] = 0;
    });

    Object.keys(monthData.meals || {}).forEach(dateKey => {
      const dailyMap = monthData.meals[dateKey];
      Object.keys(dailyMap).forEach(mId => {
        const entry = dailyMap[mId];
        const mTotal = (entry.lunch || 0) + (entry.dinner || 0) + (entry.extra || 0);
        if (memberMealsMap[mId] !== undefined) {
          memberMealsMap[mId] += mTotal;
        } else {
          memberMealsMap[mId] = mTotal;
        }
        totalMeals += mTotal;
      });
    });

    const mealRate = totalMeals > 0 ? (totalBazarExpense / totalMeals) : 0;

    let totalDeposits = 0;
    const memberDepositsMap = {};
    members.forEach(m => {
      memberDepositsMap[m.id] = 0;
    });

    (monthData.deposits || []).forEach(dep => {
      totalDeposits += (dep.amount || 0);
      if (memberDepositsMap[dep.memberId] !== undefined) {
        memberDepositsMap[dep.memberId] += (dep.amount || 0);
      } else {
        memberDepositsMap[dep.memberId] = (dep.amount || 0);
      }
    });

    const managerCashInHand = totalDeposits - totalBazarExpense;

    const memberStatements = members.map(m => {
      const mealsEaten = memberMealsMap[m.id] || 0;
      const mealCost = mealsEaten * mealRate;
      const totalDeposited = memberDepositsMap[m.id] || 0;
      const netBalance = totalDeposited - mealCost;

      let status = 'CLEAR';
      if (netBalance > 0.5) status = 'REFUND';
      else if (netBalance < -0.5) status = 'DUE';

      return {
        id: m.id,
        name: m.name,
        phone: m.phone,
        role: m.role,
        mealsEaten: mealsEaten,
        mealCost: Math.round(mealCost * 100) / 100,
        totalDeposited: totalDeposited,
        netBalance: Math.round(netBalance * 100) / 100,
        status: status,
        amountDiff: Math.abs(Math.round(netBalance * 100) / 100)
      };
    });

    return {
      messCode: currentMess ? currentMess.messCode : '',
      messName: currentMess ? currentMess.messName : '',
      managerEmail: currentMess ? currentMess.managerEmail : '',
      activeMonthKey: this.getActiveMonthKey(),
      monthLabel: monthData.label,
      totalBazarExpense,
      totalMeals,
      mealRate: Math.round(mealRate * 100) / 100,
      totalDeposits,
      managerCashInHand,
      memberStatements
    };
  }

  getDailyBreakdown(dateStr) {
    const monthData = this.getActiveMonthData();
    const mealsMap = monthData.meals[dateStr] || {};
    const dayExpenses = (monthData.expenses || []).filter(e => e.date === dateStr);
    
    let totalDayExpense = 0;
    dayExpenses.forEach(e => totalDayExpense += e.amount);

    let totalDayMeals = 0;
    Object.values(mealsMap).forEach(m => {
      totalDayMeals += (m.lunch || 0) + (m.dinner || 0) + (m.extra || 0);
    });

    return {
      date: dateStr,
      mealsMap,
      expenses: dayExpenses,
      totalExpense: totalDayExpense,
      totalMeals: totalDayMeals
    };
  }
}

window.messStore = new MultiMessStore();
