import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const AdminPanel = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      setError('');
      const [usersRes, statsRes] = await Promise.all([
        api.getAdminUsers(),
        api.getAdminStats(),
      ]);
      setUsers(usersRes.data || []);
      setStats(statsRes.data || null);
    } catch (err) {
      setError(err.message || 'Failed to load administrator data (RBAC Required)');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleToggleRole = async (targetUser) => {
    const newRole = targetUser.role === 'Admin' ? 'User' : 'Admin';
    if (window.confirm(`Change role of "${targetUser.name}" to ${newRole}?`)) {
      try {
        await api.updateAdminUserRole(targetUser.id, newRole);
        setActionSuccess(`Updated ${targetUser.name} to role ${newRole}`);
        await fetchAdminData();
      } catch (err) {
        setError(err.message || 'Failed to update user role');
      }
    }
  };

  const handleDeleteUser = async (targetUser) => {
    if (targetUser.id === user.id) {
      alert('You cannot delete your own administrative session');
      return;
    }
    if (window.confirm(`Delete user "${targetUser.name}" and all their financial transactions and budgets?`)) {
      try {
        await api.deleteAdminUser(targetUser.id);
        setActionSuccess(`User ${targetUser.name} deleted`);
        await fetchAdminData();
      } catch (err) {
        setError(err.message || 'Failed to delete user');
      }
    }
  };

  if (loading) {
    return (
      <div className="panel-loading">
        <div className="spinner"></div>
        <p>Loading Role-Based Administrator Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <h2>System Administration (RBAC Route)</h2>
          <p className="text-muted">
            Platform governance and system-wide metrics accessible strictly to users with the Admin role.
          </p>
        </div>
        <span className="role-pill admin">Role: Admin Protected</span>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {actionSuccess && <div className="alert alert-success">{actionSuccess}</div>}

      {/* System KPI Cards */}
      {stats && (
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-header">
              <span>Total Users</span>
              <span className="kpi-badge">Platform</span>
            </div>
            <div className="kpi-value">{stats.totalUsers}</div>
            <div className="kpi-footer">Active registered members</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-header">
              <span>Total Transactions</span>
              <span className="kpi-badge">Activity</span>
            </div>
            <div className="kpi-value">{stats.totalTransactions}</div>
            <div className="kpi-footer">System-wide logged transactions</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-header">
              <span>Total Budgets</span>
              <span className="kpi-badge">Planning</span>
            </div>
            <div className="kpi-value">{stats.totalBudgets}</div>
            <div className="kpi-footer">Category targets set</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-header">
              <span>Processed Volume</span>
              <span className="kpi-badge">Volume</span>
            </div>
            <div className="kpi-value text-positive">${stats.totalVolumeProcessed.toLocaleString()}</div>
            <div className="kpi-footer">Income + Expense volume</div>
          </div>
        </div>
      )}

      {/* Users Management Table */}
      <div className="panel">
        <div className="panel-header">
          <h3>User Management</h3>
          <span className="text-muted">{users.length} Registered Accounts</span>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Role</th>
                <th>Transactions</th>
                <th>Budgets</th>
                <th>Joined</th>
                <th className="text-center">Manage</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <strong>{u.name}</strong>
                    {u.id === user.id && <small className="badge-you"> (You)</small>}
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`role-pill ${u.role.toLowerCase()}`}>{u.role}</span>
                  </td>
                  <td>{u.transactionCount}</td>
                  <td>{u.budgetCount}</td>
                  <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td className="text-center">
                    <div className="action-btns">
                      <button
                        onClick={() => handleToggleRole(u)}
                        className="btn-action edit"
                        title="Toggle Role"
                      >
                        {u.role === 'Admin' ? 'Demote to User' : 'Promote to Admin'}
                      </button>
                      {u.id !== user.id && (
                        <button
                          onClick={() => handleDeleteUser(u)}
                          className="btn-action delete"
                          title="Delete User"
                        >
                          🗑️
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
