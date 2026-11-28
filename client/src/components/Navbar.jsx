import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="nav-container">
        <Link to="/dashboard" className="nav-brand">
          <span className="brand-icon">💳</span>
          <span className="brand-text">Spend<strong>Wise</strong></span>
        </Link>

        {user && (
          <nav className="nav-menu">
            <NavLink
              to="/dashboard"
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              Dashboard
            </NavLink>
            <NavLink
              to="/transactions"
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              Transactions
            </NavLink>
            <NavLink
              to="/budgets"
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              Budgets
            </NavLink>
            {isAdmin && (
              <NavLink
                to="/admin"
                className={({ isActive }) => (isActive ? 'nav-link active admin-link' : 'nav-link admin-link')}
              >
                Admin Panel
              </NavLink>
            )}
          </nav>
        )}

        <div className="nav-actions">
          {user ? (
            <div className="user-profile">
              <span className={`role-pill ${user.role.toLowerCase()}`}>{user.role}</span>
              <span className="user-name">{user.name}</span>
              <button onClick={handleLogout} className="btn-logout" title="Log out">
                Sign Out
              </button>
            </div>
          ) : (
            <div className="auth-buttons">
              <Link to="/login" className="btn btn-outline">Sign In</Link>
              <Link to="/register" className="btn btn-primary">Create Account</Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
