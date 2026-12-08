/**
 * Role-based authorization middleware factory.
 * Returns 403 if the authenticated user's role is not in the allowed list.
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to perform this action.',
      });
    }
    return next();
  };
};

module.exports = authorize;
