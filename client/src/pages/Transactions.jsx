import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import TransactionModal from '../components/TransactionModal';

const CATEGORIES = [
  'All Categories',
  'Salary',
  'Freelance',
  'Investments',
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

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [filters, setFilters] = useState({
    type: '',
    category: '',
    startDate: '',
    endDate: '',
    search: '',
    sortBy: 'date',
    sortOrder: 'desc',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);

  const fetchTransactions = async (pageToFetch = pagination.page) => {
    try {
      setLoading(true);
      setError('');

      const params = {
        page: pageToFetch,
        limit: pagination.limit,
        type: filters.type || undefined,
        category: filters.category && filters.category !== 'All Categories' ? filters.category : undefined,
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
        search: filters.search || undefined,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
      };

      const res = await api.getTransactions(params);
      setTransactions(res.data || []);
      setPagination(res.pagination || { page: pageToFetch, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message || 'Failed to fetch transactions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions(1);
  }, [filters]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleResetFilters = () => {
    setFilters({
      type: '',
      category: '',
      startDate: '',
      endDate: '',
      search: '',
      sortBy: 'date',
      sortOrder: 'desc',
    });
  };

  const handleSaveTransaction = async (data) => {
    if (editingTransaction) {
      await api.updateTransaction(editingTransaction._id, data);
    } else {
      await api.createTransaction(data);
    }
    await fetchTransactions(pagination.page);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this transaction record?')) {
      try {
        await api.deleteTransaction(id);
        await fetchTransactions(pagination.page);
      } catch (err) {
        alert(err.message || 'Failed to delete transaction');
      }
    }
  };

  const handleEdit = (tx) => {
    setEditingTransaction(tx);
    setIsModalOpen(true);
  };

  const handleOpenCreate = () => {
    setEditingTransaction(null);
    setIsModalOpen(true);
  };

  return (
    <div className="transactions-page">
      <div className="page-header">
        <div>
          <h2>Transactions Management</h2>
          <p className="text-muted">Record, filter, search, and paginate through your income and expenses.</p>
        </div>
        <button onClick={handleOpenCreate} className="btn btn-primary">
          + Add Transaction
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Filter and Search Bar */}
      <div className="filters-card">
        <div className="filter-row">
          <div className="filter-item">
            <label>Type</label>
            <select name="type" value={filters.type} onChange={handleFilterChange}>
              <option value="">All Types</option>
              <option value="income">Income Only</option>
              <option value="expense">Expense Only</option>
            </select>
          </div>

          <div className="filter-item">
            <label>Category</label>
            <select name="category" value={filters.category} onChange={handleFilterChange}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="filter-item">
            <label>From Date</label>
            <input
              type="date"
              name="startDate"
              value={filters.startDate}
              onChange={handleFilterChange}
            />
          </div>

          <div className="filter-item">
            <label>To Date</label>
            <input
              type="date"
              name="endDate"
              value={filters.endDate}
              onChange={handleFilterChange}
            />
          </div>

          <div className="filter-item search-item">
            <label>Search Keyword</label>
            <input
              type="text"
              name="search"
              value={filters.search}
              onChange={handleFilterChange}
              placeholder="Filter by note or category..."
            />
          </div>

          <div className="filter-item btn-filter-item">
            <button onClick={handleResetFilters} className="btn btn-outline btn-reset">
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="panel">
        {loading ? (
          <div className="panel-loading">
            <div className="spinner"></div>
            <p>Loading transactions...</p>
          </div>
        ) : transactions.length === 0 ? (
          <div className="empty-state">
            <h4>No transactions match your current filters.</h4>
            <p>Try adjusting your search criteria or add a new transaction.</p>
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
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx._id}>
                    <td>
                      <span className={`badge-pill ${tx.type}`}>
                        {tx.type === 'income' ? '↑ Income' : '↓ Expense'}
                      </span>
                    </td>
                    <td><strong>{tx.category}</strong></td>
                    <td>{new Date(tx.date).toLocaleDateString()}</td>
                    <td className="text-muted">{tx.note || '—'}</td>
                    <td className={`text-right font-mono font-bold ${tx.type === 'income' ? 'text-income' : 'text-expense'}`}>
                      {tx.type === 'income' ? '+' : '-'}${tx.amount.toFixed(2)}
                    </td>
                    <td className="text-center">
                      <div className="action-btns">
                        <button onClick={() => handleEdit(tx)} className="btn-action edit" title="Edit">
                          ✏️ Edit
                        </button>
                        <button onClick={() => handleDelete(tx._id)} className="btn-action delete" title="Delete">
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        <div className="pagination-bar">
          <span className="pagination-info">
            Showing Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.total} total items)
          </span>
          <div className="pagination-buttons">
            <button
              onClick={() => fetchTransactions(pagination.page - 1)}
              disabled={pagination.page <= 1}
              className="btn btn-outline btn-sm"
            >
              &larr; Previous
            </button>
            <button
              onClick={() => fetchTransactions(pagination.page + 1)}
              disabled={pagination.page >= pagination.totalPages}
              className="btn btn-outline btn-sm"
            >
              Next &rarr;
            </button>
          </div>
        </div>
      </div>

      <TransactionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveTransaction}
        initialData={editingTransaction}
      />
    </div>
  );
};

export default Transactions;
