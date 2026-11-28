const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const ErrorResponse = require('../utils/errorResponse');

// @desc    Admin: Get all users with transaction metrics
// @route   GET /api/admin/users
// @access  Private (Admin only)
const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-refreshToken').sort({ createdAt: -1 });

    // Enriched with user transaction counts
    const enrichedUsers = await Promise.all(
      users.map(async (u) => {
        const transactionCount = await Transaction.countDocuments({ user: u._id });
        const budgetCount = await Budget.countDocuments({ user: u._id });
        return {
          id: u._id,
          name: u.name,
          email: u.email,
          role: u.role,
          createdAt: u.createdAt,
          transactionCount,
          budgetCount,
        };
      })
    );

    res.status(200).json({
      success: true,
      count: enrichedUsers.length,
      data: enrichedUsers,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: Update user role (e.g. promote to Admin or demote to User)
// @route   PUT /api/admin/users/:id/role
// @access  Private (Admin only)
const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;

    if (!role || !['User', 'Admin'].includes(role)) {
      return next(new ErrorResponse('Please specify a valid role: User or Admin', 400));
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return next(new ErrorResponse(`User not found with id ${req.params.id}`, 404));
    }

    user.role = role;
    await user.save();

    res.status(200).json({
      success: true,
      message: `User role updated to ${role}`,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: Delete user and their associated data
// @route   DELETE /api/admin/users/:id
// @access  Private (Admin only)
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return next(new ErrorResponse(`User not found with id ${req.params.id}`, 404));
    }

    if (user._id.equals(req.user._id)) {
      return next(new ErrorResponse('Cannot delete your own admin account', 400));
    }

    // Cascade delete transactions and budgets
    await Promise.all([
      Transaction.deleteMany({ user: user._id }),
      Budget.deleteMany({ user: user._id }),
      user.deleteOne(),
    ]);

    res.status(200).json({
      success: true,
      message: 'User and all associated data deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: Get system-wide platform statistics
// @route   GET /api/admin/stats
// @access  Private (Admin only)
const getSystemStats = async (req, res, next) => {
  try {
    const [totalUsers, totalTransactions, totalBudgets, transactionVolume] = await Promise.all([
      User.countDocuments(),
      Transaction.countDocuments(),
      Budget.countDocuments(),
      Transaction.aggregate([
        {
          $group: {
            _id: '$type',
            totalAmount: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    let systemIncome = 0;
    let systemExpense = 0;

    transactionVolume.forEach((item) => {
      if (item._id === 'income') systemIncome = item.totalAmount;
      if (item._id === 'expense') systemExpense = item.totalAmount;
    });

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        totalTransactions,
        totalBudgets,
        systemIncome: Math.round(systemIncome * 100) / 100,
        systemExpense: Math.round(systemExpense * 100) / 100,
        totalVolumeProcessed: Math.round((systemIncome + systemExpense) * 100) / 100,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllUsers,
  updateUserRole,
  deleteUser,
  getSystemStats,
};
