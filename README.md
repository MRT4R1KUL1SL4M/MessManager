# 🍽️ Mess Manager | Smart Meal & Expense Tracker

A modern, full-stack web application designed for hostel, mess, and flat management to seamlessly track daily meals, grocery expenses, deposits, and real-time individual member balance sheets.

![License](https://img.shields.io/badge/License-MIT-blue.svg)
![Node.js](https://img.shields.io/badge/Node.js-v18%2B-brightgreen.svg)
![SQLite](https://img.shields.io/badge/Database-SQLite-003B57.svg)
![Vercel](https://img.shields.io/badge/Deployment-Vercel-black.svg)

---

## 📌 About The Project

**Mess Manager** simplifies hostel and mess management by automating meal rate calculations, expense tracking, and deposit management. Whether you're running a university hostel mess or sharing flat expenses with roommates, Mess Manager ensures transparency, accuracy, and zero hassle.

### 🌟 Key Features

- 📊 **Real-time Balance Sheet**: Automatic calculation of Total Meals, Total Expenses, Meal Rate (`Total Expense ÷ Total Meals`), Total Deposits, and Individual Member Balances (Due / Refund).
- 🍱 **Daily Meal Tracker**: Log Lunch, Dinner, and Extra meals per member for any date.
- 🛒 **Grocery & Expense Log**: Track items, costs, buyer names, and optional notes for all bazar purchases.
- 💳 **Deposit & Payment Records**: Record member payments with payment method (Cash, bKash, Nagad, Bank, etc.).
- 👥 **Member Management**: Add, edit, or remove mess members with assigned roles (Manager / Member).
- 📅 **Date Inspector**: View detailed daily meal and expense breakdowns for specific dates.
- 🔐 **Manager Authentication**: Secure PIN-based login for Manager operations while keeping read-only view accessible for mess members.
- 🔗 **Shareable Link & Print Support**: Copy share link for roommates or print a clean mess monthly sheet directly.
- 🌙 **Dark & Light Mode**: Modern, glassmorphism UI with dark and light theme toggle.

---

## 🛠️ Tech Stack

- **Frontend**: HTML5, CSS3 (Custom CSS, Modern Dark/Light Theme), Vanilla JavaScript (Modular Architecture with `app.js`, `store.js`, `components.js`, `api.js`)
- **Icons & Fonts**: FontAwesome 6, Google Fonts (Inter)
- **Backend**: Node.js (`http` module, RESTful API endpoints in `server.js`)
- **Database**: SQLite (`node:sqlite` DatabaseSync)

---

## 🚀 Quick Start (Local Setup)

### Prerequisites
- [Node.js](https://nodejs.org/) (v18.0.0 or higher)

### Steps

1. **Clone the Repository**:
   ```bash
   git clone https://github.com/MRT4R1KUL1SL4M/MessManager.git
   cd MessManager
   ```

2. **Run the Server**:
   ```bash
   node server.js
   ```

3. **Open in Browser**:
   Open `http://localhost:5000` in your web browser.

> **Default Manager Login**:
> - **Email**: `manager@gmail.com`
> - **PIN**: `1234`

---

## ☁️ Deployment (Vercel & Cloud)

This project can be deployed as a static site or serverless web application on **Vercel**:

1. Push this repository to GitHub.
2. Go to [Vercel](https://vercel.com) and import `MessManager`.
3. Set Framework Preset to **Static / Other**.
4. Click **Deploy**!

For database hosting options (Supabase / Turso), see [VERCEL_DEPLOY.md](VERCEL_DEPLOY.md).

---

## 🏷️ Topics & Tags

`mess-manager` • `meal-tracker` `hostel-management` • `expense-tracker` • `flat-expense-manager` • `mess-calculator` • `javascript` • `nodejs` • `sqlite` • `vercel` • `bazar-tracker`

---

## 📄 License

This project is licensed under the MIT License.

Developed with ❤️ by [Tarikul Islam](https://github.com/MRT4R1KUL1SL4M).
