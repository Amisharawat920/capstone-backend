# SpendWise – Personal Expense Tracker

A full-stack, enterprise-grade personal finance and budget tracking application built with the MERN stack (MongoDB, Express.js, React, Node.js). The project is cleanly separated into two standalone folders: **`backend`** and **`frontend`**.

---

## 📁 Repository Structure

```
capstone-backend/
├── backend/                       # Express.js REST API (MVC Architecture)
│   ├── config/                    # Database connection (db.js)
│   ├── controllers/               # Auth, Transaction, Budget, Admin controllers
│   ├── middleware/                # JWT protect, RBAC authorize, centralized error handler
│   ├── models/                    # User, Transaction, Budget Mongoose models
│   ├── routes/                    # Express route definitions
│   ├── utils/                     # ErrorResponse, jwtUtils
│   ├── .env                       # Environment configuration
│   ├── .env.example               # Template environment configuration
│   ├── .gitignore                 # Backend git ignore rules
│   ├── package.json               # Backend dependencies & scripts
│   ├── server.js                  # Backend server entrypoint
│   ├── test_suite.js              # Integration test suite (44 automated tests)
│   ├── SpendWise_Postman_Collection.json # Postman REST API Collection
│   └── README.md                  # Backend documentation
│
├── frontend/                      # React Frontend Application (Vite + React 19)
│   ├── src/                       # Components, Pages, Context, Services, CSS
│   │   ├── components/            # Navbar, ProtectedRoute, Pure CSS Charts, Modal
│   │   ├── context/               # AuthContext (Context API)
│   │   ├── pages/                 # Dashboard, Transactions, Budgets, AdminPanel, Login, Register
│   │   ├── services/              # Fetch API client with auto token refresh
│   │   ├── App.jsx                # Router & protected route definitions
│   │   └── index.css              # Custom styling & Pure CSS chart implementations
│   ├── dist/                      # Production build bundle
│   ├── package.json               # Frontend dependencies & scripts
│   ├── vite.config.js             # Vite configuration
│   └── README.md                  # Frontend documentation
│
├── package.json                   # Root package scripts
├── .gitignore                     # Root git ignore rules
└── README.md                      # Project documentation
```

---

## 📋 Mandatory Requirements Compliance

| Mandatory Requirement | Implementation Details |
|---|---|
| **MVC Folder Structure** | Backend separated into `models/`, `controllers/`, `routes/`, `middleware/`, and `config/` inside `backend/` |
| **Environment Variables** | Managed in `backend/.env`, documented in `backend/.env.example`, and never committed to Git |
| **Auth & Security** | Registration & Login with `bcryptjs` password hashing; short-lived JWT access tokens and rotatable refresh tokens |
| **Protected & RBAC Routes** | JWT verification middleware (`protect`) and role-based access control (`authorize('Admin')`) |
| **Mongoose Schemas & Relations** | `User`, `Transaction`, and `Budget` models with field validation and ObjectId foreign references |
| **Aggregation Pipelines & Indexes** | Multi-stage `$match`, `$group`, `$sort`, `$project` pipeline for monthly and category totals; compound and unique indexes |
| **Centralised Error Handler** | Custom `ErrorResponse` class and `errorHandler` middleware returning standard JSON formats and proper HTTP status codes |
| **Postman REST API Collection** | `backend/SpendWise_Postman_Collection.json` provided with automated token extraction and test scripts |
| **React Frontend** | Built in `frontend/` with React, React Router, Fetch API, `AuthContext` (Context API), controlled forms, protected pages, and **pure CSS charts** (no chart library) |

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js** (v18+)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI configured in `backend/.env`

### 2. Run Backend
```bash
cd backend
npm install
npm run dev
```
The backend API server starts at **`http://localhost:5000`**.

### 3. Run Frontend
```bash
cd frontend
npm install
npm run dev
```
The React frontend starts at **`http://localhost:5173`**.

---

## 🧪 Testing

### Backend Integration Tests (44 Tests)
Run the automated test suite directly from the `backend/` folder:
```bash
cd backend
node test_suite.js
```
**Result**: `44 PASSED, 0 FAILED`.

### Frontend Build Verification
Verify that the React production bundle builds without errors:
```bash
cd frontend
npm run build
```

---

## 📮 Postman Collection
Import `backend/SpendWise_Postman_Collection.json` into Postman to test all API endpoints:
- **Auth**: Register (User/Admin), Login, Refresh Token, Profile, Logout
- **Transactions**: CRUD, Pagination, Category/Date filtering
- **Analytics**: Aggregation Pipeline Summary (`/api/transactions/stats/summary`)
- **Budgets**: Set Budget, Over-Budget Warning validation, List, Delete
- **Admin (RBAC)**: Get Users, System Stats, Promote/Demote, Forbidden Route Test (403)
