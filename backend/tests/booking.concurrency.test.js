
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

describe("Booking Concurrency Tests", () => {
  let users = [];
  let eventId;
  let orderCounter = 0;

  beforeAll(async () => {
    users = await Promise.all(
      Array.from({ length: 10 }, (_, index) =>
        prisma.user.create({
          data: {
            email: `concurrency-${Date.now()}-${index}@test.com`,
            password: "testpassword123",
            role: "USER",
          },
        })
      )
    );

    const event = await prisma.event.create({
      data: {
        code: `CONCURRENCY-${Date.now()}`,
        name: "Concurrency Test Event",
        venue: "BIT Mesra",
        category: "Technology",
        dateTime: new Date(Date.now() + 86400000),
        price: 500,
        totalSeats: 5,
        availableSeats: 5,
      },
    });

    eventId = event.id;
  });

  afterAll(async () => {
    const userIds = users.map((user) => user.id);

    await prisma.payment.deleteMany({
      where: {
        booking: {
          userId: { in: userIds },
        },
      },
    });

    await prisma.booking.deleteMany({
      where: {
        userId: { in: userIds },
      },
    });

    await prisma.event.deleteMany({
      where: { id: eventId },
    });

    await prisma.user.deleteMany({
      where: {
        id: { in: userIds },
      },
    });

    await prisma.$disconnect();
  });

  beforeEach(() => {
    jest.clearAllMocks();

    process.env.RAZORPAY_KEY_ID = "rzp_test_mock";

    razorpay.orders.create.mockImplementation(async (options) => ({
      id: `order_concurrency_${++orderCounter}`,
      amount: options.amount,
      currency: options.currency,
    }));
  });

  test("should prevent overselling during simultaneous checkouts", async () => {
    const responses = await Promise.all(
      users.map((user) => {
        const token = jwt.sign(
          { userId: user.id, role: "USER" },
          process.env.JWT_SECRET
        );

        return request(app)
          .post(`/api/payments/checkout/${eventId}`)
          .set("Authorization", `Bearer ${token}`)
          .send({ tickets: 1 });
      })
    );

    const successfulCheckouts = responses.filter(
      (response) => response.statusCode === 201
    );

    const rejectedCheckouts = responses.filter(
      (response) => response.statusCode === 409
    );

    const updatedEvent = await prisma.event.findUnique({
      where: { id: eventId },
    });

    const totalBookings = await prisma.booking.count({
      where: {
        eventId,
        status: "PENDING",
      },
    });

    expect(successfulCheckouts).toHaveLength(5);
    expect(rejectedCheckouts).toHaveLength(5);
    expect(updatedEvent.availableSeats).toBe(0);
    expect(totalBookings).toBe(5);
    expect(updatedEvent.availableSeats).toBeGreaterThanOrEqual(0);
  });

  test("should restore seats only once during simultaneous cancellations", async () => {
    await prisma.event.update({
      where: { id: eventId },
      data: { availableSeats: 3 },
    });

    const booking = await prisma.booking.create({
      data: {
        userId: users[0].id,
        eventId,
        tickets: 2,
        totalPrice: 1000,
        status: "PENDING",
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    await prisma.event.update({
      where: { id: eventId },
      data: {
        availableSeats: { decrement: 2 },
      },
    });

    const token = jwt.sign(
      { userId: users[0].id, role: "USER" },
      process.env.JWT_SECRET
    );

    const responses = await Promise.all([
      request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set("Authorization", `Bearer ${token}`),

      request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set("Authorization", `Bearer ${token}`),
    ]);

    const successful = responses.filter(
      (response) => response.statusCode === 200
    );

    const rejected = responses.filter(
      (response) => response.statusCode === 409
    );

    const updatedEvent = await prisma.event.findUnique({
      where: { id: eventId },
    });

    const updatedBooking = await prisma.booking.findUnique({
      where: { id: booking.id },
    });

    expect(successful).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(updatedEvent.availableSeats).toBe(3);
    expect(updatedBooking.status).toBe("CANCELLED");
  });
});
