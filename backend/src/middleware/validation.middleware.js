
const { body, validationResult } = require("express-validator");

// bcryptjs supports a maximum of 72 password bytes
const MAX_PASSWORD_BYTES = 72;

// Common validation error handler
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: "Validation failed",
      errors: errors.array().map((error) => ({
        field: error.path,
        message: error.msg,
      })),
    });
  }

  next();
};

// Validate registration input
const validateRegister = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .bail()
    .isEmail()
    .withMessage("Please provide a valid email")
    .normalizeEmail(),

  body("password")
    .isString()
    .withMessage("Password must be a string")
    .bail()
    .isLength({ min: 8, max: 128 })
    .withMessage("Password must be between 8 and 128 characters")
    .bail()
    .custom((password) => {
      if (Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
        throw new Error("Password must not exceed 72 bytes");
      }

      return true;
    }),

  handleValidationErrors,
];

// Validate login input
const validateLogin = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .bail()
    .isEmail()
    .withMessage("Please provide a valid email")
    .normalizeEmail(),

  body("password")
    .isString()
    .withMessage("Password must be a string")
    .bail()
    .notEmpty()
    .withMessage("Password cannot be empty")
    .bail()
    .custom((password) => {
      if (Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
        throw new Error("Password must not exceed 72 bytes");
      }

      return true;
    }),

  handleValidationErrors,
];

module.exports = {
  validateRegister,
  validateLogin,
};
