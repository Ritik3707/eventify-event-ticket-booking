const authorizeAdmin = (req, res, next) => {
  // Check whether user is authenticated
  if (!req.user) {
    return res.status(401).json({
      message: "Authentication required"
    });
  }

  // Check whether user has ADMIN role
  if (req.user.role !== "ADMIN") {
    return res.status(403).json({
      message: "Access denied. Admin privileges required"
    });
  }

  // Allow admin to continue
  next();
};

module.exports = authorizeAdmin;