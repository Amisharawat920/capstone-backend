# SpendWise – React Frontend

The React frontend for the SpendWise Personal Expense Tracker application. Built with React 19, Vite, and React Router.

## 🌟 Key Features
- **Routing**: Multi-page routing with React Router (`/dashboard`, `/transactions`, `/budgets`, `/admin`, `/login`, `/register`).
- **Protected Pages**: Route guarding via `ProtectedRoute` for authenticated users and RBAC-restricted access for `Admin` users.
- **Context API State**: Centralized auth state, tokens, and active user management in `AuthContext`.
- **Fetch API Service**: Centralized API service with automatic transparent JWT token refresh on 401 Unauthorized responses.
- **Controlled Forms**: Controlled input handling and instant validation on all forms (Login, Register, Add/Edit Transactions, Set Budget).
- **Pure CSS Charts (No Chart Library)**:
  - Monthly Cash Flow comparison bar charts (`CssBarChart.jsx`).
  - Category breakdown proportional distribution meters (`CssCategoryChart.jsx`).
  - Category budget progress bars with automatic color shifts (green, amber, red) and **Over-Budget Warnings** (`Budgets.jsx`).
- **Modern UI**: Clean, high-contrast dark theme with responsive cards, tables, and modal dialogs.

## 📁 Directory Structure
```
frontend/
├── src/
│   ├── components/
│   │   ├── Navbar.jsx              # Navigation header with role badge & logout
│   │   ├── ProtectedRoute.jsx      # Route guard for authenticated & admin pages
│   │   ├── CssBarChart.jsx         # Pure CSS monthly income vs expense chart
│   │   ├── CssCategoryChart.jsx    # Pure CSS category distribution progress bars
│   │   └── TransactionModal.jsx    # Controlled modal for creating/editing transactions
│   ├── context/
│   │   └── AuthContext.jsx         # Context API auth state manager
│   ├── pages/
│   │   ├── Login.jsx               # Controlled login form with test autofill
│   │   ├── Register.jsx            # Controlled register form with role selection
│   │   ├── Dashboard.jsx           # Summary KPI cards, CSS charts, over-budget alert
│   │   ├── Transactions.jsx        # Transactions table, pagination & filters
│   │   ├── Budgets.jsx             # Category budgets & over-budget alerts
│   │   └── AdminPanel.jsx          # RBAC Admin view with platform metrics & user management
│   ├── services/
│   │   └── api.js                  # Centralized Fetch API client with auto token refresh
│   ├── App.jsx                     # Root application routes
│   ├── main.jsx                    # Application entrypoint
│   └── index.css                   # Responsive dark-mode styling & Pure CSS chart styles
├── dist/                           # Production build output
├── index.html                      # HTML template
├── vite.config.js                  # Vite configuration
└── package.json                    # Dependencies & scripts
```

## 🚀 Running the Frontend
```bash
# Install dependencies
npm install

# Start Vite dev server (runs on http://localhost:5173)
npm run dev

# Production build
npm run build
```
