const authorizeAdmin = require("../src/middleware/admin.middleware");

describe("Admin Authorization Middleware", () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    req = {
      user: null
    };

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };

    next = jest.fn();
  });

  test("should allow admin users", () => {
    req.user = {
      userId: "admin123",
      role: "ADMIN"
    };

    authorizeAdmin(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  test("should reject normal users", () => {
    req.user = {
      userId: "user123",
      role: "USER"
    };

    authorizeAdmin(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test("should reject requests without authenticated user", () => {
    authorizeAdmin(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});