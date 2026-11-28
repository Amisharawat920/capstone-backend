const Transaction = require('../models/Transaction');
const ErrorResponse = require('../utils/errorResponse');

// @desc    Create a new transaction (income or expense)
// @route   POST /api/transactions
// @access  Private
const createTransaction = async (req, res, next) => {
  try {
    const { type, category, amount, date, note } = req.body;

    if (!type || !category || amount === undefined) {
      return next(new ErrorResponse('Please provide type, category, and amount', 400));
    }

    const transaction = await Transaction.create({
      user: req.user._id,
      type,
      category: category.trim(),
      amount: Number(amount),
      date: date ? new Date(date) : new Date(),
      note: note ? note.trim() : '',
    });

    res.status(201).json({
      success: true,
      message: 'Transaction recorded successfully',
      data: transaction,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all transactions with filtering, pagination, and sorting
// @route   GET /api/transactions
// @access  Private
const getTransactions = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      type,
      category,
      startDate,
      endDate,
      search,
      sortBy = 'date',
      sortOrder = 'desc',
    } = req.query;

    const query = { user: req.user._id };

    if (type && ['income', 'expense'].includes(type.toLowerCase())) {
      query.type = type.toLowerCase();
    }

    if (category) {
      query.category = { $regex: new RegExp(`^${category}$`, 'i') };
    }

    if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        query.date.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end;
      }
    }

    if (search) {
      query.$or = [
        { note: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const sortOption = {};
    sortOption[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const [transactions, total] = await Promise.all([
      Transaction.find(query).sort(sortOption).skip(skip).limit(limitNum),
      Transaction.countDocuments(query),
    ]);

    const totalPages = Math.ceil(total / limitNum) || 1;

    res.status(200).json({
      success: true,
      count: transactions.length,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1,
      },
      data: transactions,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single transaction by ID
// @route   GET /api/transactions/:id
// @access  Private
const getTransactionById = async (req, res, next) => {
  try {
    const transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
      return next(new ErrorResponse(`Transaction not found with id ${req.params.id}`, 404));
    }

    if (!transaction.user.equals(req.user._id) && req.user.role !== 'Admin') {
      return next(new ErrorResponse('Not authorized to access this transaction', 403));
    }

    res.status(200).json({
      success: true,
      data: transaction,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a transaction
// @route   PUT /api/transactions/:id
// @access  Private
const updateTransaction = async (req, res, next) => {
  try {
    let transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
      return next(new ErrorResponse(`Transaction not found with id ${req.params.id}`, 404));
    }

    if (!transaction.user.equals(req.user._id) && req.user.role !== 'Admin') {
      return next(new ErrorResponse('Not authorized to update this transaction', 403));
    }

    const { type, category, amount, date, note } = req.body;
    if (type) transaction.type = type;
    if (category) transaction.category = category.trim();
    if (amount !== undefined) transaction.amount = Number(amount);
    if (date) transaction.date = new Date(date);
    if (note !== undefined) transaction.note = note.trim();

    await transaction.save();

    res.status(200).json({
      success: true,
      message: 'Transaction updated successfully',
      data: transaction,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a transaction
// @route   DELETE /api/transactions/:id
// @access  Private
const deleteTransaction = async (req, res, next) => {
  try {
    const transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
      return next(new ErrorResponse(`Transaction not found with id ${req.params.id}`, 404));
    }

    if (!transaction.user.equals(req.user._id) && req.user.role !== 'Admin') {
      return next(new ErrorResponse('Not authorized to delete this transaction', 403));
    }

    await transaction.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Transaction deleted successfully',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Aggregation pipeline: Monthly and Category-wise totals & summary statistics
// @route   GET /api/transactions/stats/summary
// @access  Private
const getTransactionStats = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // 1. Overall Income, Expense, and Net Balance Aggregation
    const typeTotals = await Transaction.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: '$type',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]);

    let totalIncome = 0;
    let totalExpense = 0;
    let incomeCount = 0;
    let expenseCount = 0;

    typeTotals.forEach((item) => {
      if (item._id === 'income') {
        totalIncome = item.totalAmount;
        incomeCount = item.count;
      } else if (item._id === 'expense') {
        totalExpense = item.totalAmount;
        expenseCount = item.count;
      }
    });

    const netSavings = totalIncome - totalExpense;

    // 2. Category-wise Spending Aggregation (Expenses grouped by category)
    const categoryExpenses = await Transaction.aggregate([
      { $match: { user: userId, type: 'expense' } },
      {
        $group: {
          _id: '$category',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { totalAmount: -1 } },
      {
        $project: {
          category: '$_id',
          totalAmount: { $round: ['$totalAmount', 2] },
          count: 1,
          _id: 0,
        },
      },
    ]);

    // 3. Category-wise Income Aggregation
    const categoryIncome = await Transaction.aggregate([
      { $match: { user: userId, type: 'income' } },
      {
        $group: {
          _id: '$category',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { totalAmount: -1 } },
      {
        $project: {
          category: '$_id',
          totalAmount: { $round: ['$totalAmount', 2] },
          count: 1,
          _id: 0,
        },
      },
    ]);

    // 4. Monthly totals aggregation (grouped by year and month for income and expense)
    const monthlyBreakdown = await Transaction.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
            type: '$type',
          },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Format monthly data into standard { monthKey: 'YYYY-MM', income, expense, net }
    const monthlyMap = {};
    monthlyBreakdown.forEach((item) => {
      const year = item._id.year;
      const month = String(item._id.month).padStart(2, '0');
      const key = `${year}-${month}`;

      if (!monthlyMap[key]) {
        monthlyMap[key] = { month: key, year, monthNumber: item._id.month, income: 0, expense: 0, net: 0 };
      }

      if (item._id.type === 'income') {
        monthlyMap[key].income += item.total;
      } else if (item._id.type === 'expense') {
        monthlyMap[key].expense += item.total;
      }
      monthlyMap[key].net = monthlyMap[key].income - monthlyMap[key].expense;
    });

    const monthlySummaries = Object.values(monthlyMap).sort((a, b) => a.month.localeCompare(b.month));

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalIncome: Math.round(totalIncome * 100) / 100,
          totalExpense: Math.round(totalExpense * 100) / 100,
          netSavings: Math.round(netSavings * 100) / 100,
          totalTransactions: incomeCount + expenseCount,
          incomeCount,
          expenseCount,
        },
        categoryExpenses,
        categoryIncome,
        monthlySummaries,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTransaction,
  getTransactions,
  getTransactionById,
  updateTransaction,
  deleteTransaction,
  getTransactionStats,
};
