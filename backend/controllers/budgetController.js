const Budget = require('../models/Budget');
const Transaction = require('../models/Transaction');
const ErrorResponse = require('../utils/errorResponse');

// Helper to get current YYYY-MM
const getCurrentMonthKey = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

// @desc    Set or update a budget for a category and month
// @route   POST /api/budgets
// @access  Private
const setBudget = async (req, res, next) => {
  try {
    const { category, monthlyLimit, month } = req.body;

    if (!category || monthlyLimit === undefined) {
      return next(new ErrorResponse('Please provide category and monthlyLimit', 400));
    }

    const targetMonth = month || getCurrentMonthKey();

    // Upsert budget: update if exists for user+category+month, create otherwise
    const budget = await Budget.findOneAndUpdate(
      {
        user: req.user._id,
        category: category.trim(),
        month: targetMonth,
      },
      {
        user: req.user._id,
        category: category.trim(),
        monthlyLimit: Number(monthlyLimit),
        month: targetMonth,
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    );

    res.status(200).json({
      success: true,
      message: 'Budget saved successfully',
      data: budget,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all budgets for a given month with spent calculation and over-budget warnings
// @route   GET /api/budgets
// @access  Private
const getBudgets = async (req, res, next) => {
  try {
    const month = req.query.month || getCurrentMonthKey();

    // 1. Fetch user's budgets for this month
    const budgets = await Budget.find({
      user: req.user._id,
      month,
    }).sort({ category: 1 });

    // 2. Calculate date range for the month
    const [yearStr, monthStr] = month.split('-');
    const year = parseInt(yearStr, 10);
    const monthIndex = parseInt(monthStr, 10) - 1;

    const startDate = new Date(Date.UTC(year, monthIndex, 1));
    const endDate = new Date(Date.UTC(year, monthIndex + 1, 0, 23, 59, 59, 999));

    // 3. Aggregate actual expenses per category for this month
    const expenseAgg = await Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          type: 'expense',
          date: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: '$category',
          totalSpent: { $sum: '$amount' },
        },
      },
    ]);

    const spentMap = {};
    expenseAgg.forEach((item) => {
      spentMap[item._id.toLowerCase()] = item.totalSpent;
    });

    // 4. Enrich budgets with actual spending, remaining, percent, and warnings
    let totalBudgetLimit = 0;
    let totalBudgetSpent = 0;
    let overBudgetCount = 0;

    const enrichedBudgets = budgets.map((b) => {
      const categoryKey = b.category.toLowerCase();
      const spent = spentMap[categoryKey] || 0;
      const limit = b.monthlyLimit;
      const remaining = limit - spent;
      const percentageUsed = limit > 0 ? Math.round((spent / limit) * 100) : spent > 0 ? 100 : 0;
      const isOverBudget = spent > limit;

      totalBudgetLimit += limit;
      totalBudgetSpent += spent;
      if (isOverBudget) overBudgetCount++;

      return {
        _id: b._id,
        category: b.category,
        monthlyLimit: limit,
        month: b.month,
        spent: Math.round(spent * 100) / 100,
        remaining: Math.round(remaining * 100) / 100,
        percentageUsed,
        isOverBudget,
        warning: isOverBudget
          ? `Over budget by $${Math.round((spent - limit) * 100) / 100}`
          : percentageUsed >= 80
          ? `Warning: ${percentageUsed}% of budget used`
          : null,
      };
    });

    res.status(200).json({
      success: true,
      month,
      summary: {
        totalBudgetLimit: Math.round(totalBudgetLimit * 100) / 100,
        totalBudgetSpent: Math.round(totalBudgetSpent * 100) / 100,
        overBudgetCount,
        hasOverBudgetWarning: overBudgetCount > 0,
      },
      count: enrichedBudgets.length,
      data: enrichedBudgets,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a budget
// @route   DELETE /api/budgets/:id
// @access  Private
const deleteBudget = async (req, res, next) => {
  try {
    const budget = await Budget.findById(req.params.id);

    if (!budget) {
      return next(new ErrorResponse(`Budget not found with id ${req.params.id}`, 404));
    }

    if (!budget.user.equals(req.user._id) && req.user.role !== 'Admin') {
      return next(new ErrorResponse('Not authorized to delete this budget', 403));
    }

    await budget.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Budget deleted successfully',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  setBudget,
  getBudgets,
  deleteBudget,
};
