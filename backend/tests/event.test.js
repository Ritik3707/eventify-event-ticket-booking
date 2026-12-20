
require("dotenv").config();

const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../src/app");
const prisma = require("../src/config/prisma");

describe("Event Management API", () => {
  let adminToken;
  let userToken;
  let eventId;

  beforeAll(() => {
    adminToken = jwt.sign(
      { userId: "admin123", role: "ADMIN" },
      process.env.JWT_SECRET
    );

    userToken = jwt.sign(
      { userId: "user123", role: "USER" },
      process.env.JWT_SECRET
    );
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe("POST /api/events", () => {
    test("should reject request without authentication", async () => {
      const response = await request(app)
        .post("/api/events")
        .send({});

      expect(response.statusCode).toBe(401);
    });

    test("should reject invalid event data", async () => {
      const response = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          code: "",
          name: "",
          venue: "",
          category: "",
          dateTime: "invalid-date",
          price: -100,
          totalSeats: 0
        });

      expect(response.statusCode).toBe(400);
    });

    test("should create an event successfully", async () => {
      const uniqueCode = `EVT-${Date.now()}`;

      const response = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          code: uniqueCode,
          name: "Tech Conference 2027",
          venue: "BIT Mesra",
          category: "Technology",
          dateTime: "2027-06-15T10:00:00.000Z",
          price: 499,
          totalSeats: 100
        });

      expect(response.statusCode).toBe(201);
      expect(response.body.event).toHaveProperty("id");
      expect(response.body.event.code).toBe(uniqueCode);
      expect(response.body.event.availableSeats).toBe(100);

      eventId = response.body.event.id;
    });

    test("should reject event creation by normal user", async () => {
      const response = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${userToken}`)
        .send({});

      expect(response.statusCode).toBe(403);
    });
  });

  describe("GET /api/events", () => {
    test("should return upcoming events", async () => {
      const response = await request(app)
        .get("/api/events")
        .set("Authorization", `Bearer ${userToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body).toHaveProperty("events");
      expect(response.body.events.length).toBeGreaterThan(0);
    });
  });

  describe("GET /api/events/search", () => {
    test("should search events by name", async () => {
      const response = await request(app)
        .get("/api/events/search")
        .query({ name: "Tech Conference" })
        .set("Authorization", `Bearer ${userToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.events.length).toBeGreaterThan(0);
      expect(response.body.events[0].name).toContain("Tech Conference");
    });
  });

  describe("GET /api/events/:id", () => {
    test("should return event details", async () => {
      const response = await request(app)
        .get(`/api/events/${eventId}`)
        .set("Authorization", `Bearer ${userToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.event.id).toBe(eventId);
    });
  });

  describe("Admin Event Management", () => {
  test("should update an event successfully", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Updated Tech Conference 2027",
        price: 599
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.event.name).toBe(
      "Updated Tech Conference 2027"
    );
    expect(response.body.event.price).toBe("599");
  });

  test("should reject event update by normal user", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        name: "Unauthorized Update"
      });

    expect(response.statusCode).toBe(403);
  });

  test("should add seats successfully", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        seats: 50
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.event.totalSeats).toBe(150);
    expect(response.body.event.availableSeats).toBe(150);
  });

  test("should reject invalid seat count", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        seats: -5
      });

    expect(response.statusCode).toBe(400);
  });

  test("should reject event deletion by normal user", async () => {
    const response = await request(app)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.statusCode).toBe(403);
  });

  test("should delete event successfully", async () => {
    const response = await request(app)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe("Event deleted successfully");
  });
});


});
