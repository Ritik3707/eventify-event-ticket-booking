
const request = require("supertest");
const app = require("../src/app");

// ================================
// REGISTER TESTS
// ================================

describe("POST /api/auth/register", () => {
  test("should register a new user successfully", async () => {
    const email = `success-${Date.now()}@example.com`;

    const response = await request(app)
      .post("/api/auth/register")
      .send({
        email,
        password: "Password@123"
      });

    expect(response.statusCode).toBe(201);
    expect(response.body).toHaveProperty("message");
    expect(response.body).toHaveProperty("token");
    expect(response.body.user.email).toBe(email);
    expect(response.body.user).not.toHaveProperty("password");
  });

  test("should reject duplicate email registration", async () => {
    const email = `duplicate-${Date.now()}@example.com`;

    const firstResponse = await request(app)
      .post("/api/auth/register")
      .send({
        email,
        password: "Password@123"
      });

    expect(firstResponse.statusCode).toBe(201);

    const secondResponse = await request(app)
      .post("/api/auth/register")
      .send({
        email,
        password: "Password@123"
      });

    expect(secondResponse.statusCode).toBe(409);
    expect(secondResponse.body.message).toBe(
      "Email already registered"
    );
  });

  test("should reject email registration with different casing", async () => {
    const email = `casecheck-${Date.now()}@example.com`;

    const firstResponse = await request(app)
      .post("/api/auth/register")
      .send({
        email: email.toLowerCase(),
        password: "Password@123"
      });

    expect(firstResponse.statusCode).toBe(201);

    const secondResponse = await request(app)
      .post("/api/auth/register")
      .send({
        email: email.toUpperCase(),
        password: "Password@123"
      });

    expect(secondResponse.statusCode).toBe(409);
    expect(secondResponse.body.message).toBe(
      "Email already registered"
    );
  });

  test("should accept a password of exactly 72 bytes", async () => {
    const email = `maxpass-${Date.now()}@example.com`;
    const password = "A".repeat(72);

    const response = await request(app)
      .post("/api/auth/register")
      .send({ email, password });

    expect(response.statusCode).toBe(201);
  });

  test("should reject a password exceeding 72 bytes", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        email: `longpass-${Date.now()}@example.com`,
        password: "A".repeat(73)
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Validation failed");
  });

  test("should reject non-string passwords", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        email: `invalidpass-${Date.now()}@example.com`,
        password: 12345678
      });

    expect(response.statusCode).toBe(400);
  });

  test("should reject password shorter than 8 characters", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        email: `short-${Date.now()}@example.com`,
        password: "123"
      });

    expect(response.statusCode).toBe(400);
  });

  test("should reject registration without email", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        password: "Password@123"
      });

    expect(response.statusCode).toBe(400);
  });

  test("should reject registration without password", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        email: `nopass-${Date.now()}@example.com`
      });

    expect(response.statusCode).toBe(400);
  });
});

// ================================
// LOGIN TESTS
// ================================

describe("POST /api/auth/login", () => {
  test("should login an existing user successfully", async () => {
    const email = `login-${Date.now()}@example.com`;
    const password = "Password@123";

    await request(app)
      .post("/api/auth/register")
      .send({ email, password });

    const response = await request(app)
      .post("/api/auth/login")
      .send({ email, password });

    expect(response.statusCode).toBe(200);
    expect(response.body).toHaveProperty("message");
    expect(response.body).toHaveProperty("token");
    expect(response.body.user.email).toBe(email);
    expect(response.body.user).not.toHaveProperty("password");
  });

  test("should reject incorrect password", async () => {
    const email = `wrong-${Date.now()}@example.com`;

    await request(app)
      .post("/api/auth/register")
      .send({
        email,
        password: "Password@123"
      });

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email,
        password: "WrongPassword"
      });

    expect(response.statusCode).toBe(401);
    expect(response.body.message).toBe("Invalid email or password");
  });

  test("should reject login with password exceeding 72 bytes", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: `oversized-${Date.now()}@example.com`,
        password: "A".repeat(73)
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Validation failed");
  });

  test("should reject login for an unregistered user", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: `unknown-${Date.now()}@example.com`,
        password: "Password@123"
      });

    expect(response.statusCode).toBe(401);
  });

  test("should reject login without email", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        password: "Password@123"
      });

    expect(response.statusCode).toBe(400);
  });

  test("should reject login without password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: `nopassword-${Date.now()}@example.com`
      });

    expect(response.statusCode).toBe(400);
  });
});
