import React from 'react';

// Pure CSS bar chart: NO chart libraries used
const CssBarChart = ({ monthlySummaries = [] }) => {
  if (!monthlySummaries || monthlySummaries.length === 0) {
    return (
      <div className="chart-empty-state">
        <p>No monthly transaction records found yet.</p>
        <span>Add income and expense transactions to see your monthly financial trend.</span>
      </div>
    );
  }

  // Find max value across all months to scale bars proportionally
  const maxVal = Math.max(
    ...monthlySummaries.map((m) => Math.max(m.income || 0, m.expense || 0)),
    100
  );

  return (
    <div className="css-chart-container">
      <div className="chart-header">
        <div>
          <h4>Monthly Cash Flow (Income vs Expense)</h4>
          <span className="chart-subtitle">Aggregated via MongoDB Pipeline • Drawn with Pure CSS</span>
        </div>
        <div className="chart-legend">
          <span className="legend-item"><span className="legend-color income-color"></span> Income</span>
          <span className="legend-item"><span className="legend-color expense-color"></span> Expense</span>
        </div>
      </div>

      <div className="css-bar-chart">
        <div className="chart-grid-lines">
          <span className="grid-line top-line"><small>${Math.round(maxVal)}</small></span>
          <span className="grid-line mid-line"><small>${Math.round(maxVal / 2)}</small></span>
          <span className="grid-line base-line"><small>$0</small></span>
        </div>

        <div className="chart-bars-wrap">
          {monthlySummaries.map((item) => {
            const incomeHeight = Math.min(100, Math.round(((item.income || 0) / maxVal) * 100));
            const expenseHeight = Math.min(100, Math.round(((item.expense || 0) / maxVal) * 100));

            return (
              <div key={item.month} className="bar-group">
                <div className="bars-pair">
                  <div
                    className="css-bar bar-income"
                    style={{ height: `${Math.max(incomeHeight, 4)}%` }}
                    title={`Income: $${item.income?.toFixed(2)}`}
                  >
                    <span className="bar-tooltip">${item.income?.toFixed(0)}</span>
                  </div>
                  <div
                    className="css-bar bar-expense"
                    style={{ height: `${Math.max(expenseHeight, 4)}%` }}
                    title={`Expense: $${item.expense?.toFixed(2)}`}
                  >
                    <span className="bar-tooltip">${item.expense?.toFixed(0)}</span>
                  </div>
                </div>
                <div className="bar-label">{item.month}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CssBarChart;
