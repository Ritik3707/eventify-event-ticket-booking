
const request = require("supertest");
const jwt = require("jsonwebtoken");

jest.mock("../src/config/razorpay", () => ({
  orders: {
    create: jest.fn(),
  },
  payments: {
    fetch: jest.fn(),
  },
}));

const razorpay = require("../src/config/razorpay");
const app = require("../src/app");
const prisma = require("../src/config/prisma");

describe("Booking API", () => {
  let userToken;
  let userId;
  let otherUserToken;
  let otherUserId;
  let eventId;
  let pastEventId;
  let bookingId;

  beforeAll(async () => {
    const user = await prisma.user.create({
      data: {
        email: `booking-${Date.now()}@test.com`,
        password: "testpassword123",
        role: "USER",
      },
    });

    userId = user.id;

    userToken = jwt.sign(
      { userId, role: "USER" },
      process.env.JWT_SECRET
    );

    const otherUser = await prisma.user.create({
      data: {
        email: `other-${Date.now()}@test.com`,
        password: "testpassword123",
        role: "USER",
      },
    });

    otherUserId = otherUser.id;

    otherUserToken = jwt.sign(
      { userId: otherUserId, role: "USER" },
      process.env.JWT_SECRET
    );

    const event = await prisma.event.create({
      data: {
        code: `BOOK-${Date.now()}`,
        name: "Booking Test Event",
        venue: "BIT Mesra",
        category: "Technology",
        dateTime: new Date("2030-06-15T10:00:00.000Z"),
        price: 500,
        totalSeats: 10,
        availableSeats: 10,
      },
    });

    eventId = event.id;

    const pastEvent = await prisma.event.create({
      data: {
        code: `PAST-${Date.now()}`,
        name: "Past Test Event",
        venue: "BIT Mesra",
        category: "Technology",
        dateTime: new Date("2020-06-15T10:00:00.000Z"),
        price: 300,
        totalSeats: 10,
        availableSeats: 10,
      },
    });

    pastEventId = pastEvent.id;
  });

  afterAll(async () => {
    await prisma.payment.deleteMany({
      where: {
        booking: {
          userId: { in: [userId, otherUserId] },
        },
      },
    });

    await prisma.booking.deleteMany({
      where: {
        userId: { in: [userId, otherUserId] },
      },
    });

    await prisma.event.deleteMany({
      where: {
        id: { in: [eventId, pastEventId] },
      },
    });

    await prisma.user.deleteMany({
      where: {
        id: { in: [userId, otherUserId] },
      },
    });

    await prisma.$disconnect();
  });

  beforeEach(() => {
    jest.clearAllMocks();

    process.env.RAZORPAY_KEY_ID = "rzp_test_mock";

    razorpay.orders.create.mockResolvedValue({
      id: `order_${Date.now()}_${Math.random()}`,
      amount: 100000,
      currency: "INR",
    });
  });

  test("should reject checkout without authentication", async () => {
    const response = await request(app)
      .post(`/api/payments/checkout/${eventId}`)
      .send({ tickets: 2 });

    expect(response.statusCode).toBe(401);
  });

  test("should create checkout and pending booking successfully", async () => {
    const response = await request(app)
      .post(`/api/payments/checkout/${eventId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(response.statusCode).toBe(201);
    expect(response.body.checkout).toBeDefined();
    expect(response.body.checkout.bookingId).toBeDefined();
    expect(response.body.checkout.orderId).toBeDefined();
    expect(response.body.checkout.amount).toBe(100000);
    expect(response.body.checkout.currency).toBe("INR");

    bookingId = response.body.checkout.bookingId;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
    });

    expect(booking.tickets).toBe(2);
    expect(booking.totalPrice.toNumber()).toBe(1000);
    expect(booking.status).toBe("PENDING");
    expect(booking.expiresAt).toBeInstanceOf(Date);

    const payment = await prisma.payment.findFirst({
      where: { bookingId },
    });

    expect(payment).not.toBeNull();
    expect(payment.status).toBe("INITIATED");
    expect(payment.providerOrderId).toBe(
      response.body.checkout.orderId
    );

    const updatedEvent = await prisma.event.findUnique({
      where: { id: eventId },
    });

    expect(updatedEvent.availableSeats).toBe(8);
    expect(razorpay.orders.create).toHaveBeenCalledTimes(1);
  });

  test("should reject invalid ticket quantity", async () => {
    const response = await request(app)
      .post(`/api/payments/checkout/${eventId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 0 });

    expect(response.statusCode).toBe(400);
  });

  test("should reject checkout when seats are insufficient", async () => {
    const response = await request(app)
      .post(`/api/payments/checkout/${eventId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 20 });

    expect(response.statusCode).toBe(409);
  });

  test("should reject checkout for a past event", async () => {
    const response = await request(app)
      .post(`/api/payments/checkout/${pastEventId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(response.statusCode).toBe(400);
  });

  test("should return logged-in user's bookings", async () => {
    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body).toHaveProperty("bookings");
    expect(response.body.count).toBe(1);
    expect(response.body.bookings[0].userId).toBe(userId);
    expect(response.body.bookings[0].eventId).toBe(eventId);
    expect(response.body.bookings[0].status).toBe("PENDING");
  });

  test("should reject cancellation by another user", async () => {
    const response = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${otherUserToken}`);

    expect(response.statusCode).toBe(403);
  });

  test("should cancel booking and restore available seats", async () => {
    const response = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.booking.status).toBe("CANCELLED");

    const updatedEvent = await prisma.event.findUnique({
      where: { id: eventId },
    });

    expect(updatedEvent.availableSeats).toBe(10);
  });

  test("should reject cancelling an already cancelled booking", async () => {
    const response = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.statusCode).toBe(409);
  });

  test("should reject cancellation after event starts", async () => {
    const pastBooking = await prisma.booking.create({
      data: {
        userId,
        eventId: pastEventId,
        tickets: 1,
        totalPrice: 300,
      },
    });

    const response = await request(app)
      .post(`/api/bookings/${pastBooking.id}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.statusCode).toBe(400);
  });
});
