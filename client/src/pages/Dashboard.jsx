import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import CssBarChart from '../components/CssBarChart';
import CssCategoryChart from '../components/CssCategoryChart';
import TransactionModal from '../components/TransactionModal';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [budgets, setBudgets] = useState([]);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');

      const [statsRes, budgetsRes, transRes] = await Promise.all([
        api.getTransactionStats(),
        api.getBudgets(),
        api.getTransactions({ limit: 5, sortBy: 'date', sortOrder: 'desc' }),
      ]);

      setStats(statsRes.data);
      setBudgets(budgetsRes.data || []);
      setRecentTransactions(transRes.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleSaveTransaction = async (data) => {
    await api.createTransaction(data);
    await fetchDashboardData();
  };

  const overBudgetCategories = budgets.filter((b) => b.isOverBudget);

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner"></div>
        <p>Crunching your financial analytics...</p>
      </div>
    );
  }

  const summary = stats?.summary || { totalIncome: 0, totalExpense: 0, netSavings: 0, totalTransactions: 0 };

  return (
    <div className="dashboard-page">
      {/* Welcome Banner */}
      <div className="dashboard-header">
        <div>
          <h2>Hello, {user?.name}! 👋</h2>
          <p className="text-muted">Here is your financial snapshot and monthly budget performance.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn btn-primary">
          + Record Transaction
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Over Budget Alert Banner */}
      {overBudgetCategories.length > 0 && (
        <div className="alert-banner warning">
          <div className="alert-icon">⚠️</div>
          <div className="alert-body">
            <strong>Over-Budget Warning Detected!</strong>
            <p>
              You have exceeded your budget in {overBudgetCategories.length} {overBudgetCategories.length === 1 ? 'category' : 'categories'}:{' '}
              {overBudgetCategories.map((b) => `${b.category} (Over by $${(b.spent - b.monthlyLimit).toFixed(2)})`).join(', ')}.
            </p>
          </div>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card balance-card">
          <div className="kpi-header">
            <span>Net Balance</span>
            <span className="kpi-badge">Savings</span>
          </div>
          <div className={`kpi-value ${summary.netSavings >= 0 ? 'text-positive' : 'text-negative'}`}>
            ${summary.netSavings.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
          <div className="kpi-footer">Income minus expenses to date</div>
        </div>

        <div className="kpi-card income-card">
          <div className="kpi-header">
            <span>Total Income</span>
            <span className="kpi-badge income">↑ In</span>
          </div>
          <div className="kpi-value text-income">
            ${summary.totalIncome.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
          <div className="kpi-footer">{summary.incomeCount || 0} income deposits recorded</div>
        </div>

        <div className="kpi-card expense-card">
          <div className="kpi-header">
            <span>Total Expenses</span>
            <span className="kpi-badge expense">↓ Out</span>
          </div>
          <div className="kpi-value text-expense">
            ${summary.totalExpense.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
          <div className="kpi-footer">{summary.expenseCount || 0} expense transactions</div>
        </div>

        <div className="kpi-card budget-card">
          <div className="kpi-header">
            <span>Active Budgets</span>
            <span className="kpi-badge">{budgets.length} Monitored</span>
          </div>
          <div className="kpi-value">
            {overBudgetCategories.length > 0 ? (
              <span className="text-warning">{overBudgetCategories.length} Over Budget</span>
            ) : (
              <span className="text-positive">All on Track</span>
            )}
          </div>
          <div className="kpi-footer">Based on current month thresholds</div>
        </div>
      </div>

      {/* Charts Section: Pure CSS Charts */}
      <div className="charts-grid">
        <div className="chart-panel">
          <CssBarChart monthlySummaries={stats?.monthlySummaries || []} />
        </div>
        <div className="chart-panel">
          <CssCategoryChart categoryExpenses={stats?.categoryExpenses || []} />
        </div>
      </div>

      {/* Recent Transactions List */}
      <div className="panel recent-transactions-panel">
        <div className="panel-header">
          <h3>Recent Transactions</h3>
          <a href="/transactions" className="btn-link">View All &rarr;</a>
        </div>
        {recentTransactions.length === 0 ? (
          <div className="empty-state">
            <p>No transactions recorded yet. Click "+ Record Transaction" to add your first one!</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Note</th>
                  <th className="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {recentTransactions.map((tx) => (
                  <tr key={tx._id}>
                    <td>
                      <span className={`badge-pill ${tx.type}`}>
                        {tx.type === 'income' ? '↑ Income' : '↓ Expense'}
                      </span>
                    </td>
                    <td><strong>{tx.category}</strong></td>
                    <td>{new Date(tx.date).toLocaleDateString()}</td>
                    <td className="text-muted">{tx.note || '—'}</td>
                    <td className={`text-right font-mono ${tx.type === 'income' ? 'text-income' : 'text-expense'}`}>
                      {tx.type === 'income' ? '+' : '-'}${tx.amount.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Transaction Modal */}
      <TransactionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveTransaction}
      />
    </div>
  );
};

export default Dashboard;
