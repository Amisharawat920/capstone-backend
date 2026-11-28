const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ErrorResponse = require('../utils/errorResponse');

// Protect routes - verify access token
const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.accessToken) {
    token = req.cookies.accessToken;
  }

  if (!token) {
    return next(new ErrorResponse('Not authorized to access this route. No token provided.', 401));
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'spendwise_jwt_access_secret_fallback'
    );

    const user = await User.findById(decoded.id);
    if (!user) {
      return next(new ErrorResponse('The user belonging to this token no longer exists.', 401));
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new ErrorResponse('Token expired. Please refresh your session.', 401));
    }
    return next(new ErrorResponse('Not authorized, token validation failed.', 401));
  }
};

// Grant access to specific roles (RBAC)
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(
        new ErrorResponse(
          `Access forbidden: Role '${req.user ? req.user.role : 'Unknown'}' is not authorized to perform this action`,
          403
        )
      );
    }
    next();
  };
};

module.exports = {
  protect,
  authorize,
};
