const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '.env') });

const BASE_URL = 'http://localhost:5000/api';

async function runTestSuite() {
  console.log('========================================================');
  console.log('🚀 RUNNING SPENDWISE FULL VERIFICATION & TEST SUITE');
  console.log('========================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  }

  try {
    // Start Express server in-process for testing
    require('./server');
    await new Promise((resolve) => setTimeout(resolve, 1500));

    // 1. Health Check
    console.log('[1/9] Testing System Health Check...');
    const healthRes = await fetch(`${BASE_URL}/health`);
    const healthData = await healthRes.json();
    assert(healthRes.status === 200, 'Health check returns 200 status');
    assert(healthData.status === 'success', 'Health check status is success');

    // 2. Authentication: Register User
    console.log('\n[2/9] Testing User & Admin Registration...');
    const testUserEmail = `alex.test.${Date.now()}@example.com`;
    const regRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Alex Tester',
        email: testUserEmail,
        password: 'Password123!',
        role: 'User',
      }),
    });
    const regData = await regRes.json();
    assert(regRes.status === 201, 'User registration returns 201 Created');
    assert(!!regData.accessToken, 'Access token returned on register');
    assert(!!regData.refreshToken, 'Refresh token returned on register');
    assert(regData.user.role === 'User', 'Registered role is User');

    const userAccessToken = regData.accessToken;
    const userRefreshToken = regData.refreshToken;

    // Register Admin
    const testAdminEmail = `admin.test.${Date.now()}@spendwise.internal`;
    const adminRegRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'System Admin Tester',
        email: testAdminEmail,
        password: 'AdminPassword123!',
        role: 'Admin',
      }),
    });
    const adminRegData = await adminRegRes.json();
    assert(adminRegRes.status === 201, 'Admin registration returns 201 Created');
    assert(adminRegData.user.role === 'Admin', 'Admin registered with Admin role');
    const adminAccessToken = adminRegData.accessToken;

    // 3. Login & Refresh Token Flow
    console.log('\n[3/9] Testing Login & Refresh Token Flow...');
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testUserEmail,
        password: 'Password123!',
      }),
    });
    const loginData = await loginRes.json();
    assert(loginRes.status === 200, 'Login succeeds with 200 OK');
    assert(!!loginData.accessToken, 'Login returns new access token');
    assert(!!loginData.refreshToken, 'Login returns new refresh token');
    const currentRefreshToken = loginData.refreshToken;

    // Refresh Token
    const refreshRes = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: currentRefreshToken }),
    });
    const refreshData = await refreshRes.json();
    if (refreshRes.status !== 200) {
      console.log('    [REFRESH_DEBUG]:', refreshRes.status, refreshData);
    }
    assert(refreshRes.status === 200, 'Refresh token returns 200 OK');
    assert(!!refreshData.accessToken, 'Issued new refreshed access token');
    assert(!!refreshData.refreshToken, 'Issued rotated refresh token');

    // Protected Route Profile
    const meRes = await fetch(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${userAccessToken}` },
    });
    const meData = await meRes.json();
    assert(meRes.status === 200, 'Protected /auth/me returns 200 OK');
    assert(meData.user.email === testUserEmail, 'Profile email matches authenticated user');

    // 4. Transactions CRUD
    console.log('\n[4/9] Testing Transactions CRUD...');
    // Create Income
    const incomeRes = await fetch(`${BASE_URL}/transactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAccessToken}`,
      },
      body: JSON.stringify({
        type: 'income',
        category: 'Salary',
        amount: 5000,
        note: 'Bi-weekly tech payroll',
        date: '2026-11-01',
      }),
    });
    const incomeData = await incomeRes.json();
    assert(incomeRes.status === 201, 'Created income transaction with 201 Created');
    assert(incomeData.data.amount === 5000, 'Income amount matches 5000');

    // Create Expenses
    await fetch(`${BASE_URL}/transactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAccessToken}`,
      },
      body: JSON.stringify({
        type: 'expense',
        category: 'Food & Dining',
        amount: 150,
        note: 'Grocery store trip',
        date: '2026-11-03',
      }),
    });

    await fetch(`${BASE_URL}/transactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAccessToken}`,
      },
      body: JSON.stringify({
        type: 'expense',
        category: 'Entertainment',
        amount: 120,
        note: 'Concert ticket',
        date: '2026-11-05',
      }),
    });

    // List Transactions with Pagination & Filtering
    const listRes = await fetch(`${BASE_URL}/transactions?page=1&limit=10&category=Food%20%26%20Dining`, {
      headers: { Authorization: `Bearer ${userAccessToken}` },
    });
    const listData = await listRes.json();
    assert(listRes.status === 200, 'Filtered transactions list returns 200 OK');
    assert(listData.data.length === 1, 'Filter by category Food & Dining returns 1 item');
    assert(listData.pagination.total === 1, 'Pagination reflects filtered count');

    // 5. Aggregation Pipeline Query
    console.log('\n[5/9] Testing Aggregation Pipeline (Monthly & Category-wise totals)...');
    const statsRes = await fetch(`${BASE_URL}/transactions/stats/summary`, {
      headers: { Authorization: `Bearer ${userAccessToken}` },
    });
    const statsData = await statsRes.json();
    assert(statsRes.status === 200, 'Aggregation stats returns 200 OK');
    assert(statsData.data.summary.totalIncome === 5000, 'Aggregated totalIncome is 5000');
    assert(statsData.data.summary.totalExpense === 270, 'Aggregated totalExpense is 270 (150+120)');
    assert(statsData.data.summary.netSavings === 4730, 'Aggregated netSavings is 4730 (5000-270)');
    assert(statsData.data.categoryExpenses.length >= 2, 'Aggregated category breakdown has >= 2 expense categories');
    assert(statsData.data.monthlySummaries.length >= 1, 'Aggregated monthly cash flow breakdown present');

    // 6. Budgets & Over-Budget Warnings
    console.log('\n[6/9] Testing Budgets & Over-Budget Warnings...');
    // Set budget for Food & Dining: $300 limit (Spent is $150 -> NOT over budget)
    await fetch(`${BASE_URL}/budgets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAccessToken}`,
      },
      body: JSON.stringify({
        category: 'Food & Dining',
        monthlyLimit: 300,
        month: '2026-11',
      }),
    });

    // Set budget for Entertainment: $80 limit (Spent is $120 -> OVER BUDGET!)
    await fetch(`${BASE_URL}/budgets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAccessToken}`,
      },
      body: JSON.stringify({
        category: 'Entertainment',
        monthlyLimit: 80,
        month: '2026-11',
      }),
    });

    const budgetsRes = await fetch(`${BASE_URL}/budgets?month=2026-11`, {
      headers: { Authorization: `Bearer ${userAccessToken}` },
    });
    const budgetsData = await budgetsRes.json();
    assert(budgetsRes.status === 200, 'Get budgets returns 200 OK');
    assert(budgetsData.data.length === 2, 'Returns 2 active budgets');
    assert(budgetsData.summary.hasOverBudgetWarning === true, 'Detected over-budget warning condition');

    const entBudget = budgetsData.data.find((b) => b.category === 'Entertainment');
    assert(entBudget.isOverBudget === true, 'Entertainment budget flagged isOverBudget = true');
    assert(entBudget.percentageUsed === 150, 'Entertainment percentage used is 150% ($120 / $80)');
    assert(!!entBudget.warning, 'Entertainment budget includes warning message');

    const foodBudget = budgetsData.data.find((b) => b.category === 'Food & Dining');
    assert(foodBudget.isOverBudget === false, 'Food & Dining is not over budget (50% used)');

    // 7. Role-Based Access Control (RBAC)
    console.log('\n[7/9] Testing Role-Based Access Control (RBAC)...');
    // Normal user attempting to access Admin route -> Expect 403 Forbidden
    const forbiddenRes = await fetch(`${BASE_URL}/admin/users`, {
      headers: { Authorization: `Bearer ${userAccessToken}` },
    });
    assert(forbiddenRes.status === 403, 'Normal user blocked with 403 Forbidden on Admin route');

    // Admin user accessing Admin route -> Expect 200 OK
    const adminRes = await fetch(`${BASE_URL}/admin/users`, {
      headers: { Authorization: `Bearer ${adminAccessToken}` },
    });
    const adminData = await adminRes.json();
    assert(adminRes.status === 200, 'Admin authorized with 200 OK on Admin route');
    assert(Array.isArray(adminData.data), 'Admin receives list of users');

    const adminStatsRes = await fetch(`${BASE_URL}/admin/stats`, {
      headers: { Authorization: `Bearer ${adminAccessToken}` },
    });
    const adminStatsData = await adminStatsRes.json();
    assert(adminStatsRes.status === 200, 'Admin receives platform-wide system statistics');
    assert(adminStatsData.data.totalUsers >= 2, 'Admin system stats counts users correctly');

    // 8. Centralised Error Handling
    console.log('\n[8/9] Testing Centralised Error Handling...');
    // Missing required field -> 400 Bad Request
    const badReq = await fetch(`${BASE_URL}/transactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAccessToken}`,
      },
      body: JSON.stringify({ note: 'Incomplete transaction' }),
    });
    const badReqData = await badReq.json();
    assert(badReq.status === 400, 'Missing fields triggers 400 Bad Request');
    assert(badReqData.success === false, 'Response has success = false');

    // Unauthenticated access -> 401 Unauthorized
    const unauthReq = await fetch(`${BASE_URL}/transactions`);
    assert(unauthReq.status === 401, 'Unauthenticated request triggers 401 Unauthorized');

    // 9. Schema Indexes Verification
    console.log('\n[9/9] Testing Mongoose Indexes...');
    const User = require('./models/User');
    const Transaction = require('./models/Transaction');
    const Budget = require('./models/Budget');

    const userIndexes = User.schema.indexes();
    const transIndexes = Transaction.schema.indexes();
    const budgetIndexes = Budget.schema.indexes();

    assert(transIndexes.length >= 3, `Transaction schema has ${transIndexes.length} compound indexes defined`);
    assert(budgetIndexes.length >= 1, `Budget schema has unique compound index defined`);

    console.log('\n========================================================');
    console.log(`📊 TEST SUITE SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('========================================================\n');

    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Fatal error during test run:', err);
    process.exit(1);
  }
}

runTestSuite();
