/* ==========================================================================
   Mess Tracker Server - Zero Demo Data Production Server
   ========================================================================== */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const PORT = 5000;
const DB_PATH = path.join(__dirname, 'mess.db');

// Initialize SQLite Database
const db = new DatabaseSync(DB_PATH);

function initDatabase() {
  console.log('Initializing Clean Production Database at mess.db...');
  
  db.exec(`
    CREATE TABLE IF NOT EXISTS members (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT,
      role TEXT DEFAULT 'Member'
    );

    CREATE TABLE IF NOT EXISTS meals (
      date TEXT NOT NULL,
      member_id TEXT NOT NULL,
      lunch INTEGER DEFAULT 0,
      dinner INTEGER DEFAULT 0,
      extra INTEGER DEFAULT 0,
      PRIMARY KEY (date, member_id),
      FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      item TEXT NOT NULL,
      amount REAL NOT NULL,
      buyer_id TEXT NOT NULL,
      note TEXT,
      FOREIGN KEY (buyer_id) REFERENCES members(id)
    );

    CREATE TABLE IF NOT EXISTS deposits (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      member_id TEXT NOT NULL,
      amount REAL NOT NULL,
      method TEXT DEFAULT 'Cash',
      note TEXT,
      FOREIGN KEY (member_id) REFERENCES members(id)
    );

    CREATE TABLE IF NOT EXISTS manager_auth (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      email TEXT DEFAULT 'manager@gmail.com',
      pin TEXT DEFAULT '1234'
    );
  `);

  // Ensure default Manager credentials exist
  db.prepare('INSERT OR REPLACE INTO manager_auth (id, email, pin) VALUES (1, ?, ?)').run('manager@gmail.com', '1234');
}

initDatabase();

// In-Memory Active Manager Sessions
const activeSessions = new Set();

function parseJSONBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(e);
      }
    });
  });
}

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mimeTypes = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
  };
  return mimeTypes[ext] || 'application/octet-stream';
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host}`);
  const pathname = urlObj.pathname;
  const method = req.method;

  const sendJSON = (data, status = 200) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(data));
  };

  if (!pathname.startsWith('/api/')) {
    let filePath = path.join(__dirname, pathname === '/' ? 'index.html' : pathname);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const mime = getMimeType(filePath);
      res.writeHead(200, { 'Content-Type': mime });
      fs.createReadStream(filePath).pipe(res);
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
    }
    return;
  }

  // --- API Endpoints ---

  if (method === 'GET' && pathname === '/api/summary') {
    try {
      const expRow = db.prepare('SELECT COALESCE(SUM(amount), 0) as totalBazarExpense FROM expenses').get();
      const mealRow = db.prepare('SELECT COALESCE(SUM(lunch + dinner + extra), 0) as totalMeals FROM meals').get();
      const depRow = db.prepare('SELECT COALESCE(SUM(amount), 0) as totalDeposits FROM deposits').get();

      const totalBazarExpense = expRow.totalBazarExpense;
      const totalMeals = mealRow.totalMeals;
      const totalDeposits = depRow.totalDeposits;
      const mealRate = totalMeals > 0 ? (totalBazarExpense / totalMeals) : 0;
      const managerCashInHand = totalDeposits - totalBazarExpense;

      const members = db.prepare('SELECT id, name, phone, role FROM members').all();
      const memberStatements = members.map(m => {
        const mMeals = db.prepare('SELECT COALESCE(SUM(lunch + dinner + extra), 0) as count FROM meals WHERE member_id = ?').get(m.id).count;
        const mDeps = db.prepare('SELECT COALESCE(SUM(amount), 0) as total FROM deposits WHERE member_id = ?').get(m.id).total;
        
        const mealCost = mMeals * mealRate;
        const netBalance = mDeps - mealCost;
        let status = 'CLEAR';
        if (netBalance > 0.5) status = 'REFUND';
        else if (netBalance < -0.5) status = 'DUE';

        return {
          id: m.id,
          name: m.name,
          phone: m.phone,
          role: m.role,
          mealsEaten: mMeals,
          mealCost: Math.round(mealCost * 100) / 100,
          totalDeposited: mDeps,
          netBalance: Math.round(netBalance * 100) / 100,
          status,
          amountDiff: Math.abs(Math.round(netBalance * 100) / 100)
        };
      });

      return sendJSON({
        totalBazarExpense,
        totalMeals,
        mealRate: Math.round(mealRate * 100) / 100,
        totalDeposits,
        managerCashInHand,
        memberStatements
      });
    } catch (e) {
      console.error(e);
      return sendJSON({ error: e.message }, 500);
    }
  }

  if (method === 'GET' && pathname === '/api/meals') {
    const date = urlObj.searchParams.get('date');
    const rows = db.prepare('SELECT * FROM meals WHERE date = ?').all(date);
    const mealsMap = {};
    rows.forEach(r => {
      mealsMap[r.member_id] = { lunch: r.lunch, dinner: r.dinner, extra: r.extra };
    });
    return sendJSON(mealsMap);
  }

  if (method === 'POST' && pathname === '/api/meals') {
    try {
      const body = await parseJSONBody(req);
      const { date, memberId, lunch, dinner, extra } = body;
      
      const stmt = db.prepare(`
        INSERT INTO meals (date, member_id, lunch, dinner, extra)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(date, member_id) DO UPDATE SET
          lunch = excluded.lunch,
          dinner = excluded.dinner,
          extra = excluded.extra
      `);
      stmt.run(date, memberId, lunch, dinner, extra || 0);
      return sendJSON({ success: true });
    } catch (e) {
      return sendJSON({ error: e.message }, 500);
    }
  }

  if (method === 'POST' && pathname === '/api/meals/mark-all') {
    try {
      const body = await parseJSONBody(req);
      const { date, lunch, dinner } = body;
      const members = db.prepare('SELECT id FROM members').all();
      
      const stmt = db.prepare(`
        INSERT INTO meals (date, member_id, lunch, dinner, extra)
        VALUES (?, ?, ?, ?, 0)
        ON CONFLICT(date, member_id) DO UPDATE SET
          lunch = excluded.lunch,
          dinner = excluded.dinner
      `);

      members.forEach(m => {
        stmt.run(date, m.id, lunch, dinner);
      });

      return sendJSON({ success: true });
    } catch (e) {
      return sendJSON({ error: e.message }, 500);
    }
  }

  if (method === 'GET' && pathname === '/api/expenses') {
    const rows = db.prepare('SELECT * FROM expenses ORDER BY date DESC').all();
    return sendJSON(rows);
  }

  if (method === 'POST' && pathname === '/api/expenses') {
    try {
      const body = await parseJSONBody(req);
      const { date, item, amount, buyerId, note } = body;
      const id = 'exp_' + Date.now();
      db.prepare('INSERT INTO expenses (id, date, item, amount, buyer_id, note) VALUES (?, ?, ?, ?, ?, ?)').run(id, date, item, amount, buyerId, note || '');
      return sendJSON({ success: true, id });
    } catch (e) {
      return sendJSON({ error: e.message }, 500);
    }
  }

  if (method === 'DELETE' && pathname.startsWith('/api/expenses/')) {
    const id = pathname.split('/api/expenses/')[1];
    db.prepare('DELETE FROM expenses WHERE id = ?').run(id);
    return sendJSON({ success: true });
  }

  if (method === 'GET' && pathname === '/api/deposits') {
    const rows = db.prepare('SELECT * FROM deposits ORDER BY date DESC').all();
    return sendJSON(rows);
  }

  if (method === 'POST' && pathname === '/api/deposits') {
    try {
      const body = await parseJSONBody(req);
      const { date, memberId, amount, method, note } = body;
      const id = 'dep_' + Date.now();
      db.prepare('INSERT INTO deposits (id, date, member_id, amount, method, note) VALUES (?, ?, ?, ?, ?, ?)').run(id, date, memberId, amount, method || 'Cash', note || '');
      return sendJSON({ success: true, id });
    } catch (e) {
      return sendJSON({ error: e.message }, 500);
    }
  }

  if (method === 'DELETE' && pathname.startsWith('/api/deposits/')) {
    const id = pathname.split('/api/deposits/')[1];
    db.prepare('DELETE FROM deposits WHERE id = ?').run(id);
    return sendJSON({ success: true });
  }

  if (method === 'GET' && pathname === '/api/members') {
    const rows = db.prepare('SELECT * FROM members').all();
    return sendJSON(rows);
  }

  if (method === 'POST' && pathname === '/api/members') {
    try {
      const body = await parseJSONBody(req);
      const { id, name, phone, role } = body;
      if (id) {
        db.prepare('UPDATE members SET name = ?, phone = ?, role = ? WHERE id = ?').run(name, phone, role, id);
      } else {
        const newId = 'm_' + Date.now();
        db.prepare('INSERT INTO members (id, name, phone, role) VALUES (?, ?, ?, ?)').run(newId, name, phone, role || 'Member');
      }
      return sendJSON({ success: true });
    } catch (e) {
      return sendJSON({ error: e.message }, 500);
    }
  }

  if (method === 'DELETE' && pathname.startsWith('/api/members/')) {
    const id = pathname.split('/api/members/')[1];
    db.prepare('DELETE FROM members WHERE id = ?').run(id);
    return sendJSON({ success: true });
  }

  if (method === 'POST' && pathname === '/api/auth/login') {
    try {
      const body = await parseJSONBody(req);
      const { emailOrPin, password } = body;
      const config = db.prepare('SELECT email, pin FROM manager_auth WHERE id = 1').get();

      const input = (emailOrPin || '').trim().toLowerCase();
      const passInput = (password || emailOrPin || '').trim();

      const isEmailMatch = (input === config.email.toLowerCase()) && (passInput === config.pin);
      const isPinMatch = passInput === config.pin || input === config.pin;

      if (isEmailMatch || isPinMatch) {
        const token = 'token_' + Date.now();
        activeSessions.add(token);
        return sendJSON({ success: true, token });
      } else {
        return sendJSON({ success: false, message: 'Invalid Manager Email or PIN' }, 401);
      }
    } catch (e) {
      return sendJSON({ error: e.message }, 500);
    }
  }

  sendJSON({ error: 'Endpoint Not Found' }, 404);
});

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
