const express = require('express');
const router = express.Router();
const {
  setBudget,
  getBudgets,
  deleteBudget,
} = require('../controllers/budgetController');
const { protect } = require('../middleware/authMiddleware');

// All budget routes are protected
router.use(protect);

router.route('/')
  .get(getBudgets)
  .post(setBudget);

router.route('/:id')
  .delete(deleteBudget);

module.exports = router;
