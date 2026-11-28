import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

const EXPENSE_CATEGORIES = [
  'Food & Dining',
  'Housing',
  'Transportation',
  'Utilities',
  'Entertainment',
  'Healthcare',
  'Shopping',
  'Education',
  'Travel',
  'Personal Care',
  'Other Expense',
];

const getCurrentMonthKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const Budgets = () => {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());
  const [budgets, setBudgets] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Controlled form state for setting budget
  const [formData, setFormData] = useState({
    category: 'Food & Dining',
    monthlyLimit: '',
  });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formSuccess, setFormSuccess] = useState('');

  const fetchBudgets = async (month = selectedMonth) => {
    try {
      setLoading(true);
      setError('');
      const res = await api.getBudgets(month);
      setBudgets(res.data || []);
      setSummary(res.summary || null);
    } catch (err) {
      setError(err.message || 'Failed to fetch budgets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBudgets(selectedMonth);
  }, [selectedMonth]);

  const handleFormChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setFormSuccess('');
  };

  const handleSetBudget = async (e) => {
    e.preventDefault();
    if (!formData.category || !formData.monthlyLimit || Number(formData.monthlyLimit) < 0) {
      setError('Please provide a valid category and non-negative budget limit');
      return;
    }

    try {
      setFormSubmitting(true);
      await api.setBudget(formData.category, Number(formData.monthlyLimit), selectedMonth);
      setFormSuccess(`Budget for ${formData.category} set to $${formData.monthlyLimit} for ${selectedMonth}`);
      setFormData({ category: 'Food & Dining', monthlyLimit: '' });
      await fetchBudgets(selectedMonth);
    } catch (err) {
      setError(err.message || 'Failed to save budget');
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleDeleteBudget = async (id, category) => {
    if (window.confirm(`Delete the budget limit for ${category}?`)) {
      try {
        await api.deleteBudget(id);
        await fetchBudgets(selectedMonth);
      } catch (err) {
        alert(err.message || 'Failed to delete budget');
      }
    }
  };

  return (
    <div className="budgets-page">
      <div className="page-header">
        <div>
          <h2>Category Budgets & Over-Budget Warnings</h2>
          <p className="text-muted">
            Set category limits for any month and receive automated visual alerts if spending breaches targets.
          </p>
        </div>
        <div className="month-selector">
          <label htmlFor="monthPicker">Month: </label>
          <input
            id="monthPicker"
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          />
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {formSuccess && <div className="alert alert-success">{formSuccess}</div>}

      {/* Over-budget alert headline */}
      {summary?.hasOverBudgetWarning && (
        <div className="alert-banner warning">
          <span className="alert-icon">🚨</span>
          <div>
            <strong>Attention: {summary.overBudgetCount} {summary.overBudgetCount === 1 ? 'Budget' : 'Budgets'} Exceeded!</strong>
            <p>Review the highlighted cards below where actual expenses exceeded your designated monthly limits.</p>
          </div>
        </div>
      )}

      <div className="budgets-layout">
        {/* Set / Update Budget Form */}
        <div className="panel budget-form-panel">
          <h3>Set / Update Category Limit</h3>
          <p className="panel-subtitle">For {selectedMonth}</p>
          <form onSubmit={handleSetBudget} className="budget-form">
            <div className="form-group">
              <label htmlFor="category">Expense Category</label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleFormChange}
                required
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="monthlyLimit">Monthly Limit ($)</label>
              <input
                id="monthlyLimit"
                type="number"
                step="1"
                min="0"
                name="monthlyLimit"
                value={formData.monthlyLimit}
                onChange={handleFormChange}
                placeholder="e.g. 400"
                required
              />
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={formSubmitting}>
              {formSubmitting ? 'Saving...' : 'Save Category Budget'}
            </button>
          </form>

          {summary && (
            <div className="budget-summary-box">
              <h4>Month Summary</h4>
              <div className="summary-row">
                <span>Total Budget Cap:</span>
                <strong>${summary.totalBudgetLimit.toFixed(2)}</strong>
              </div>
              <div className="summary-row">
                <span>Actual Expenses:</span>
                <strong>${summary.totalBudgetSpent.toFixed(2)}</strong>
              </div>
            </div>
          )}
        </div>

        {/* Budgets List with Progress Bars */}
        <div className="panel budget-cards-panel">
          <h3>Active Budgets for {selectedMonth}</h3>

          {loading ? (
            <div className="panel-loading">
              <div className="spinner"></div>
              <p>Evaluating budgets & actual spending...</p>
            </div>
          ) : budgets.length === 0 ? (
            <div className="empty-state">
              <p>No category budgets defined for {selectedMonth} yet.</p>
              <span>Use the form on the left to set your first spending limit!</span>
            </div>
          ) : (
            <div className="budget-cards-grid">
              {budgets.map((b) => {
                const fillWidth = Math.min(100, b.percentageUsed);
                let progressClass = 'progress-normal';
                if (b.isOverBudget) {
                  progressClass = 'progress-danger';
                } else if (b.percentageUsed >= 75) {
                  progressClass = 'progress-warning';
                }

                return (
                  <div
                    key={b._id}
                    className={`budget-card-item ${b.isOverBudget ? 'card-overbudget' : ''}`}
                  >
                    <div className="budget-card-header">
                      <span className="budget-category-title">{b.category}</span>
                      <button
                        onClick={() => handleDeleteBudget(b._id, b.category)}
                        className="btn-trash"
                        title="Delete Budget"
                      >
                        🗑️
                      </button>
                    </div>

                    <div className="budget-metrics">
                      <div>
                        <span className="metric-label">Spent</span>
                        <div className="metric-val text-expense">${b.spent.toFixed(2)}</div>
                      </div>
                      <div className="text-right">
                        <span className="metric-label">Limit</span>
                        <div className="metric-val">${b.monthlyLimit.toFixed(2)}</div>
                      </div>
                    </div>

                    {/* Pure CSS Progress Bar */}
                    <div className="budget-progress-track">
                      <div
                        className={`budget-progress-fill ${progressClass}`}
                        style={{ width: `${fillWidth}%` }}
                      ></div>
                    </div>

                    <div className="budget-card-footer">
                      <span className="percentage-text">
                        {b.percentageUsed}% used
                      </span>

                      {b.isOverBudget ? (
                        <span className="badge-warning-pill">
                          ⚠️ Over by ${(b.spent - b.monthlyLimit).toFixed(2)}
                        </span>
                      ) : (
                        <span className="remaining-text">
                          ${b.remaining.toFixed(2)} left
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Budgets;
