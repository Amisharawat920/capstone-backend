# SpendWise – Personal Expense Tracker

A full-stack, enterprise-grade personal finance and budget tracking application built with the MERN stack (MongoDB, Express.js, React, Node.js). SpendWise enables users to log income and expenses, establish category budgets, track over-budget conditions with automated alerts, and inspect interactive visual analytics built with **pure CSS charts** (without external chart libraries).

---

## 📋 Mandatory Requirements Compliance

| Mandatory Requirement | Implementation Details |
|---|---|
| **MVC Folder Structure** | Separated into `models/`, `controllers/`, `routes/`, `middleware/`, and `config/` |
| **Environment Variables** | Managed in `.env`, documented in `.env.example`, and ignored in `.gitignore` |
| **Auth & Security** | Registration & Login with `bcryptjs` password hashing; short-lived JWT access tokens and rotatable refresh tokens |
| **Protected & RBAC Routes** | JWT verification middleware (`protect`) and role-based access control (`authorize('Admin')`) |
| **Mongoose Schemas & Relations** | `User`, `Transaction`, and `Budget` models with field validation and ObjectId foreign references |
| **Aggregation Pipelines & Indexes** | Multi-stage `$match`, `$group`, `$sort`, `$project` pipeline for monthly and category totals; compound and unique indexes |
| **Centralised Error Handler** | Custom `ErrorResponse` class and `errorHandler` middleware returning standard JSON formats and proper HTTP status codes |
| **Postman REST API Collection** | `SpendWise_Postman_Collection.json` provided with automated token extraction and test scripts |
| **React Frontend** | Built with React, `react-router-dom`, Fetch API, `AuthContext` (Context API), controlled forms, protected pages, and pure CSS charts |

---

## 🏗️ Backend Architecture (MVC)

```
capstone-backend/
├── config/
│   └── db.js                 # Mongoose connection & MongoDB setup
├── controllers/
│   ├── authController.js        # Register, Login, Refresh Token, Logout, GetMe
│   ├── transactionController.js # Transaction CRUD, Filtering, Pagination, Aggregations
│   ├── budgetController.js      # Budget Upsert, List with Over-Budget warnings, Delete
│   └── adminController.js       # Admin RBAC routes: User management & System statistics
├── middleware/
│   ├── authMiddleware.js        # JWT protect & role-based authorize middleware
│   └── errorMiddleware.js       # Centralized error handler and 404 handler
├── models/
│   ├── User.js                  # User schema with bcrypt hash pre-save hook & role enum
│   ├── Transaction.js           # Transaction schema with compound indexes
│   └── Budget.js                # Budget schema with unique compound index
├── routes/
│   ├── authRoutes.js            # /api/auth
│   ├── transactionRoutes.js     # /api/transactions
│   ├── budgetRoutes.js          # /api/budgets
│   └── adminRoutes.js           # /api/admin
├── utils/
│   ├── errorResponse.js         # Custom App Error class
│   └── jwtUtils.js              # Access and refresh token signers
├── client/                      # React Frontend application (Vite)
│   ├── src/
│   │   ├── components/          # Navbar, ProtectedRoute, CssBarChart, CssCategoryChart, Modal
│   │   ├── context/             # AuthContext (Context API)
│   │   ├── pages/               # Login, Register, Dashboard, Transactions, Budgets, AdminPanel
│   │   ├── services/            # Centralized Fetch API client with automatic token refresh
│   │   ├── App.jsx              # App routes & layout
│   │   └── index.css            # Custom responsive dark-mode styling & Pure CSS charts
│   └── package.json
├── SpendWise_Postman_Collection.json  # Complete REST API Postman Collection
├── test_suite.js                # Automated end-to-end integration test runner (44 tests)
├── .env.example                 # Template for environment variables
├── .gitignore                   # Excludes .env, node_modules, build artifacts
├── package.json                 # Backend scripts & dependencies
└── server.js                    # Express application entrypoint
```

---

## 🗄️ Database Schemas & Indexes

### 1. `User` Collection
- `name`: String (Required, trimmed, max 50 chars)
- `email`: String (Required, unique, lowercase, regex-validated)
- `password`: String (Required, bcrypt hashed, min 6 chars)
- `role`: String (Enum: `['User', 'Admin']`, default: `'User'`)
- `refreshToken`: String (JWT refresh token)
- **Index**: Unique index on `email`.

### 2. `Transaction` Collection
- `user`: ObjectId (Ref to `User`, Required, Indexed)
- `type`: String (Enum: `['income', 'expense']`, Required)
- `category`: String (Required, trimmed)
- `amount`: Number (Required, min: 0.01)
- `date`: Date (Required, default: `Date.now`, Indexed)
- `note`: String (Optional note, max 500 chars)
- **Compound Indexes**:
  - `{ user: 1, date: -1 }`
  - `{ user: 1, category: 1 }`
  - `{ user: 1, type: 1 }`
  - `{ user: 1, type: 1, date: -1 }`

### 3. `Budget` Collection
- `user`: ObjectId (Ref to `User`, Required, Indexed)
- `category`: String (Required, trimmed)
- `monthlyLimit`: Number (Required, min: 0)
- `month`: String (Required, format: `YYYY-MM`)
- **Compound Unique Index**:
  - `{ user: 1, category: 1, month: 1 }` (guarantees one budget target per category per month per user)

---

## 📊 Aggregation Pipeline Queries

SpendWise utilizes multi-stage MongoDB aggregation pipelines inside `transactionController.js`:
1. **Overall Balance Pipeline**: `$match` by `user`, `$group` by `$type` to compute `$sum: '$amount'`, delivering total income, total expense, and net savings.
2. **Category Breakdown Pipeline**: `$match` expenses by user, `$group` by `$category` with `$sum: '$amount'`, `$sort: { totalAmount: -1 }`, and `$project` to calculate percentage and total per category.
3. **Monthly Cash Flow Pipeline**: `$match` by user, `$group` by `{ year: { $year: '$date' }, month: { $month: '$date' }, type: '$type' }` to extract monthly trends.
4. **Budget vs. Actual Spending Calculation**: Computes actual spending within the calendar month and evaluates whether `spent > monthlyLimit`, triggering an `isOverBudget` flag and precise difference.

---

## 🛡️ Role-Based Access Control (RBAC)

- **User**: Can manage their own transactions, view personal analytics, set category budgets, and update profile.
- **Admin**: Inherits all User capabilities plus exclusive access to `/api/admin/*`:
  - `GET /api/admin/users`: List all platform users with transaction and budget counts.
  - `PUT /api/admin/users/:id/role`: Promote or demote users between `'User'` and `'Admin'`.
  - `GET /api/admin/stats`: Inspect platform-wide aggregates (total users, total transaction volume, total budgets).
  - `DELETE /api/admin/users/:id`: Delete a user and cascade-delete their transactions and budgets.

Attempts by regular users to access Admin routes immediately return **`403 Forbidden`**.

---

## 🎨 Pure CSS Charts (No Chart Library)

Per the strict requirement that **no external chart library** be used:
- **Monthly Income vs Expense Bar Chart** (`CssBarChart.jsx`): Drawn using CSS flexbox, proportional height percentages (`style={{ height: '${percent}%' }}`), hover tooltips, and gridlines.
- **Category Spending Bars** (`CssCategoryChart.jsx`): Pure CSS progress meters with color-coded dot legends and dynamic percentage widths.
- **Budget Progress Bars** (`Budgets.jsx`): Responsive CSS tracks that dynamically shift colors from **Green** (< 75%) to **Amber** (75-100%) to **Bright Red** (> 100%) with an **Over-Budget Warning Badge**.

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js (v18+)
- MongoDB (running locally at `mongodb://127.0.0.1:27017` or MongoDB Atlas URI)

### 2. Environment Setup
The `.env` file is already created:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/spendwise
JWT_SECRET=spendwise_super_secret_jwt_access_key_2026_xyz
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=spendwise_super_secret_jwt_refresh_key_2026_abc
JWT_REFRESH_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### 3. Run Backend & Frontend

#### Option A: Unified Full-Stack Server
The backend automatically serves the built React client:
```bash
npm start
```
Open **[http://localhost:5000](http://localhost:5000)** in your browser!

#### Option B: Independent Development Servers
```bash
# Terminal 1 - Backend API Server
npm run dev

# Terminal 2 - React Client (Vite Dev Server)
cd client
npm run dev
```
Open **[http://localhost:5173](http://localhost:5173)** in your browser!

---

## 🧪 Testing

Run the automated integration test suite:
```bash
node test_suite.js
```
Expected output: **`44 PASSED, 0 FAILED`**.

---

## 📮 Postman Collection

Import `SpendWise_Postman_Collection.json` into Postman. It includes:
1. **Health Check** (`GET /api/health`)
2. **Auth**: Register User, Register Admin, Login, Profile, Refresh Token, Logout
3. **Transactions**: Create Income, Create Expenses, List with Pagination & Category Filters, Get by ID, Update, Delete
4. **Analytics**: Aggregation Pipeline Summary (`GET /api/transactions/stats/summary`)
5. **Budgets**: Set Budget, Trigger Over-Budget Warning, List Budgets with Warnings, Delete
6. **Admin (RBAC)**: Get Users, Get System Stats, Promote/Demote, Forbidden Route Test (403)
