require("dotenv").config();

const jwt = require("jsonwebtoken");
const authenticateToken = require("../src/middleware/auth.middleware");

describe("JWT Authentication Middleware", () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    req = {
      headers: {}
    };

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };

    next = jest.fn();
  });

  test("should reject request without token", () => {
    authenticateToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test("should reject invalid token", () => {
    req.headers.authorization = "Bearer invalid-token";

    authenticateToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test("should allow request with valid token", () => {
    const token = jwt.sign(
      { userId: "user123", role: "USER" },
      process.env.JWT_SECRET
    );

    req.headers.authorization = `Bearer ${token}`;

    authenticateToken(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(req.user).toEqual({
      userId: "user123",
      role: "USER"
    });
  });
});