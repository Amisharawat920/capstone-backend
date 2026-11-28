import React from 'react';

// Pure CSS category distribution: NO chart libraries used
const CssCategoryChart = ({ categoryExpenses = [] }) => {
  if (!categoryExpenses || categoryExpenses.length === 0) {
    return (
      <div className="chart-empty-state">
        <p>No expense categories logged yet.</p>
      </div>
    );
  }

  const totalExpense = categoryExpenses.reduce((sum, c) => sum + (c.totalAmount || 0), 0);

  const colors = [
    '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
    '#ec4899', '#14b8a6', '#6366f1', '#f97316', '#06b6d4',
  ];

  return (
    <div className="category-chart-container">
      <div className="chart-header">
        <h4>Category Breakdown</h4>
        <span className="chart-subtitle">${totalExpense.toFixed(2)} Total Spent</span>
      </div>

      <div className="category-bars-list">
        {categoryExpenses.map((cat, index) => {
          const percentage = totalExpense > 0 ? Math.round((cat.totalAmount / totalExpense) * 100) : 0;
          const color = colors[index % colors.length];

          return (
            <div key={cat.category} className="cat-bar-item">
              <div className="cat-info">
                <span className="cat-name">
                  <span className="cat-dot" style={{ backgroundColor: color }}></span>
                  {cat.category}
                </span>
                <span className="cat-amount">
                  ${cat.totalAmount.toFixed(2)} <strong>({percentage}%)</strong>
                </span>
              </div>
              <div className="cat-progress-bg">
                <div
                  className="cat-progress-fill"
                  style={{
                    width: `${percentage}%`,
                    backgroundColor: color,
                  }}
                ></div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CssCategoryChart;
