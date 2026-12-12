
const authService = require("../services/auth.service");

// REGISTER USER
const register = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password || password.length < 8) {
      return res.status(400).json({
        message:
          "Valid email and password of at least 8 characters are required"
      });
    }

    const result = await authService.registerUser({
      email,
      password
    });

    return res.status(201).json({
      message: "User registered successfully",
      ...result
    });
  } catch (error) {
    next(error);
  }
};

// LOGIN USER
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const result = await authService.loginUser({
      email,
      password
    });

    return res.status(200).json({
      message: "Login successful",
      ...result
    });
  } catch (error) {
    next(error);
  }
};

// EXPORT BOTH FUNCTIONS
module.exports = {
  register,
  login
};
