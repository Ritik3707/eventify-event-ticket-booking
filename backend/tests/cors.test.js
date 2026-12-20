
const request = require("supertest");
const app = require("../src/app");

describe("CORS Security Tests", () => {
  const allowedOrigin = "http://localhost:5173";
  const unauthorizedOrigin = "https://malicious-example.com";

  test("should allow requests from configured frontend origin", async () => {
    const response = await request(app)
      .get("/api/events")
      .set("Origin", allowedOrigin);

    expect(response.headers["access-control-allow-origin"])
      .toBe(allowedOrigin);
  });

  test("should reject requests from unauthorized origins", async () => {
    const response = await request(app)
      .get("/api/events")
      .set("Origin", unauthorizedOrigin);

    expect(response.statusCode).toBe(403);
    expect(response.body.message).toBe(
      "Origin not allowed by CORS"
    );
    expect(response.headers["access-control-allow-origin"])
      .toBeUndefined();
  });

  test("should allow requests without an Origin header", async () => {
    const response = await request(app)
      .get("/api/events");

    expect(response.headers["access-control-allow-origin"])
      .toBeUndefined();
    expect(response.statusCode).not.toBe(500);
  });
});
