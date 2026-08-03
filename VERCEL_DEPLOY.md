# Vercel Deployment & Production Database Guide

Follow this simple guide to deploy your **Mess Tracker Web App** to Vercel for free with zero demo data.

---

## 🚀 Step 1: Deploy to Vercel (1-Click Static / Serverless)

1. Upload/Push this project folder to your **GitHub** repository.
2. Go to **[vercel.com](https://vercel.com)** -> Click **Add New Project**.
3. Import your GitHub repository.
4. Framework Preset: **Other / Static HTML**.
5. Click **Deploy**! Your site is live instantly!

---

## 🗄️ Step 2: Production Database Options for Vercel

Vercel functions run in a serverless environment. For a production database on Vercel:

### Option A: Supabase (100% Free PostgreSQL - Recommended)
1. Create a free account on **[supabase.com](https://supabase.com)**.
2. Create a project and run the SQL table migrations provided in `server.js`:
   ```sql
   CREATE TABLE members (id TEXT PRIMARY KEY, name TEXT, phone TEXT, role TEXT);
   CREATE TABLE meals (date TEXT, member_id TEXT, lunch INT, dinner INT, extra INT, PRIMARY KEY(date, member_id));
   CREATE TABLE expenses (id TEXT PRIMARY KEY, date TEXT, item TEXT, amount REAL, buyer_id TEXT, note TEXT);
   CREATE TABLE deposits (id TEXT PRIMARY KEY, date TEXT, member_id TEXT, amount REAL, method TEXT, note TEXT);
   CREATE TABLE manager_auth (id INT PRIMARY KEY, email TEXT, pin TEXT);
   ```

### Option B: Turso Database (100% Free SQLite at Edge)
- Turso provides hosted edge SQLite databases (`libsql`). Connect Turso DB URL in your environment variables.

---

## 🔑 Shared Link for Members
- Members can open your Vercel URL directly: `https://your-mess-app.vercel.app`
- Click **"Share Link"** in the header to copy the link anytime!
