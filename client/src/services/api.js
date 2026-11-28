const API_BASE_URL = 'http://localhost:5000/api';

class ApiService {
  getAccessToken() {
    return localStorage.getItem('spendwise_access_token');
  }

  getRefreshToken() {
    return localStorage.getItem('spendwise_refresh_token');
  }

  setTokens(accessToken, refreshToken) {
    if (accessToken) localStorage.setItem('spendwise_access_token', accessToken);
    if (refreshToken) localStorage.setItem('spendwise_refresh_token', refreshToken);
  }

  clearTokens() {
    localStorage.removeItem('spendwise_access_token');
    localStorage.removeItem('spendwise_refresh_token');
    localStorage.removeItem('spendwise_user');
  }

  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    const token = this.getAccessToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    let response = await fetch(url, {
      ...options,
      headers,
    });

    // If 401 Unauthorized, attempt refresh token flow once
    if (response.status === 401 && !options._retry && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/register')) {
      const refreshed = await this.refreshTokenFlow();
      if (refreshed) {
        options._retry = true;
        const newToken = this.getAccessToken();
        headers['Authorization'] = `Bearer ${newToken}`;
        response = await fetch(url, {
          ...options,
          headers,
        });
      }
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const error = new Error(data.error || 'An error occurred with your request');
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  }

  async refreshTokenFlow() {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      this.clearTokens();
      return false;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!res.ok) {
        this.clearTokens();
        return false;
      }

      const data = await res.json();
      if (data.accessToken) {
        this.setTokens(data.accessToken, data.refreshToken || refreshToken);
        return true;
      }
      return false;
    } catch {
      this.clearTokens();
      return false;
    }
  }

  // Auth endpoints
  async register(name, email, password, role = 'User') {
    const data = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role }),
    });
    if (data.accessToken) {
      this.setTokens(data.accessToken, data.refreshToken);
      localStorage.setItem('spendwise_user', JSON.stringify(data.user));
    }
    return data;
  }

  async login(email, password) {
    const data = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (data.accessToken) {
      this.setTokens(data.accessToken, data.refreshToken);
      localStorage.setItem('spendwise_user', JSON.stringify(data.user));
    }
    return data;
  }

  async logout() {
    try {
      await this.request('/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    } finally {
      this.clearTokens();
    }
  }

  async getMe() {
    return await this.request('/auth/me');
  }

  // Transactions
  async getTransactions(params = {}) {
    const queryString = new URLSearchParams(
      Object.entries(params).filter(([, val]) => val !== undefined && val !== '')
    ).toString();
    return await this.request(`/transactions${queryString ? `?${queryString}` : ''}`);
  }

  async getTransactionStats() {
    return await this.request('/transactions/stats/summary');
  }

  async createTransaction(transactionData) {
    return await this.request('/transactions', {
      method: 'POST',
      body: JSON.stringify(transactionData),
    });
  }

  async updateTransaction(id, transactionData) {
    return await this.request(`/transactions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(transactionData),
    });
  }

  async deleteTransaction(id) {
    return await this.request(`/transactions/${id}`, {
      method: 'DELETE',
    });
  }

  // Budgets
  async getBudgets(month) {
    return await this.request(`/budgets${month ? `?month=${month}` : ''}`);
  }

  async setBudget(category, monthlyLimit, month) {
    return await this.request('/budgets', {
      method: 'POST',
      body: JSON.stringify({ category, monthlyLimit, month }),
    });
  }

  async deleteBudget(id) {
    return await this.request(`/budgets/${id}`, {
      method: 'DELETE',
    });
  }

  // Admin
  async getAdminUsers() {
    return await this.request('/admin/users');
  }

  async getAdminStats() {
    return await this.request('/admin/stats');
  }

  async updateAdminUserRole(userId, role) {
    return await this.request(`/admin/users/${userId}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    });
  }

  async deleteAdminUser(userId) {
    return await this.request(`/admin/users/${userId}`, {
      method: 'DELETE',
    });
  }
}

export const api = new ApiService();
