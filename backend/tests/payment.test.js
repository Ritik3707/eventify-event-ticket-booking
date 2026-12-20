
const crypto = require("crypto");
const { Prisma } = require("@prisma/client");

jest.mock("../src/config/prisma", () => ({
  $transaction: jest.fn(),
  booking: {
    updateMany: jest.fn(),
  },
  event: {
    update: jest.fn(),
  },
  payment: {
    create: jest.fn(),
    findFirst: jest.fn(),
  },
}));

jest.mock("../src/config/razorpay", () => ({
  orders: {
    create: jest.fn(),
  },
  payments: {
    fetch: jest.fn(),
  },
}));

const prisma = require("../src/config/prisma");
const razorpay = require("../src/config/razorpay");
const {
  createCheckout,
  verifyPayment,
} = require("../src/services/payment.service");

const makeDecimal = (value) => new Prisma.Decimal(value);

const makeEvent = (overrides = {}) => ({
  id: "event-123",
  dateTime: new Date(Date.now() + 86400000),
  price: makeDecimal(500),
  availableSeats: 10,
  ...overrides,
});

const makeBooking = (overrides = {}) => ({
  id: "booking-123",
  userId: "user-123",
  eventId: "event-123",
  tickets: 2,
  totalPrice: makeDecimal(1000),
  status: "PENDING",
  expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  ...overrides,
});

const makePayment = (overrides = {}) => ({
  id: "payment-123",
  bookingId: "booking-123",
  provider: "RAZORPAY",
  providerOrderId: "order-123",
  providerPaymentId: null,
  amount: makeDecimal(1000),
  currency: "INR",
  status: "INITIATED",
  failureReason: null,
  booking: makeBooking(),
  ...overrides,
});

const createSignature = (orderId, paymentId) =>
  crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

describe("Payment Service", () => {
  let tx;

  beforeEach(() => {
    jest.clearAllMocks();

    tx = {
      event: {
        findUnique: jest.fn(),
        updateMany: jest.fn(),
        update: jest.fn(),
      },
      booking: {
        create: jest.fn(),
        updateMany: jest.fn(),
      },
      payment: {
        create: jest.fn(),
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };

    prisma.$transaction.mockImplementation(async (callback) => {
      return callback(tx);
    });

    process.env.RAZORPAY_KEY_ID = "rzp_test_mock";
    process.env.RAZORPAY_KEY_SECRET = "test_secret";
  });

  describe("createCheckout", () => {
    test("should reject invalid ticket quantity", async () => {
      await expect(
        createCheckout("user-123", "event-123", 0)
      ).rejects.toMatchObject({
        statusCode: 400,
      });

      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    test("should reject missing event", async () => {
      tx.event.findUnique.mockResolvedValue(null);

      await expect(
        createCheckout("user-123", "event-123", 2)
      ).rejects.toMatchObject({
        statusCode: 404,
      });
    });

    test("should reject booking for past event", async () => {
      tx.event.findUnique.mockResolvedValue(
        makeEvent({
          dateTime: new Date(Date.now() - 86400000),
        })
      );

      await expect(
        createCheckout("user-123", "event-123", 2)
      ).rejects.toMatchObject({
        statusCode: 400,
      });
    });

    test("should reject when seats are unavailable", async () => {
      tx.event.findUnique.mockResolvedValue(makeEvent());
      tx.event.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        createCheckout("user-123", "event-123", 2)
      ).rejects.toMatchObject({
        statusCode: 409,
      });

      expect(tx.booking.create).not.toHaveBeenCalled();
    });

    test("should create checkout successfully", async () => {
      const booking = makeBooking();

      tx.event.findUnique.mockResolvedValue(makeEvent());
      tx.event.updateMany.mockResolvedValue({ count: 1 });
      tx.booking.create.mockResolvedValue(booking);

      razorpay.orders.create.mockResolvedValue({
        id: "order-123",
        amount: 100000,
        currency: "INR",
      });

      prisma.payment.create.mockResolvedValue({
        id: "payment-123",
      });

      const result = await createCheckout(
        "user-123",
        "event-123",
        2
      );

      expect(result).toEqual({
        bookingId: "booking-123",
        orderId: "order-123",
        amount: 100000,
        currency: "INR",
        keyId: "rzp_test_mock",
      });

      expect(tx.event.updateMany).toHaveBeenCalled();
      expect(tx.booking.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: "PENDING",
            tickets: 2,
          }),
        })
      );

      expect(razorpay.orders.create).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 100000,
          currency: "INR",
        })
      );

      expect(prisma.payment.create).toHaveBeenCalled();
    });

    test("should release seats when Razorpay order creation fails", async () => {
      const booking = makeBooking();

      tx.event.findUnique.mockResolvedValue(makeEvent());
      tx.event.updateMany.mockResolvedValue({ count: 1 });
      tx.booking.create.mockResolvedValue(booking);
      tx.booking.updateMany.mockResolvedValue({ count: 1 });

      razorpay.orders.create.mockRejectedValue(
        new Error("Razorpay unavailable")
      );

      await expect(
        createCheckout("user-123", "event-123", 2)
      ).rejects.toMatchObject({
        statusCode: 502,
      });

      expect(tx.booking.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: "booking-123",
            status: "PENDING",
          },
         data: {
  status: "EXPIRED",
  expiresAt: null,
},
        })
      );

      expect(tx.event.update).toHaveBeenCalled();
    });
  });

  describe("verifyPayment", () => {
    const orderId = "order-123";
    const paymentId = "pay-123";

    test("should reject missing verification details", async () => {
      await expect(
        verifyPayment("user-123", "booking-123", orderId, paymentId, "")
      ).rejects.toMatchObject({
        statusCode: 400,
      });
    });

    test("should reject invalid payment signature", async () => {
      await expect(
        verifyPayment(
          "user-123",
          "booking-123",
          orderId,
          paymentId,
          "a".repeat(64)
        )
      ).rejects.toMatchObject({
        statusCode: 400,
        message: "Invalid payment signature",
      });

      expect(prisma.payment.findFirst).not.toHaveBeenCalled();
    });

    test("should reject payment when booking is not found", async () => {
      prisma.payment.findFirst.mockResolvedValue(null);

      await expect(
        verifyPayment(
          "user-123",
          "booking-123",
          orderId,
          paymentId,
          createSignature(orderId, paymentId)
        )
      ).rejects.toMatchObject({
        statusCode: 404,
      });
    });

    test("should reject a different payment ID for the same order", async () => {
      prisma.payment.findFirst.mockResolvedValue(
        makePayment({
          providerPaymentId: "another-payment",
        })
      );

      await expect(
        verifyPayment(
          "user-123",
          "booking-123",
          orderId,
          paymentId,
          createSignature(orderId, paymentId)
        )
      ).rejects.toMatchObject({
        statusCode: 409,
      });
    });

    test("should confirm booking after successful captured payment", async () => {
      prisma.payment.findFirst.mockResolvedValue(makePayment());

      razorpay.payments.fetch.mockResolvedValue({
        order_id: orderId,
        amount: 100000,
        currency: "INR",
        status: "captured",
      });

      tx.payment.findUnique.mockResolvedValue(makePayment());
      tx.booking.updateMany.mockResolvedValue({ count: 1 });
      tx.payment.update.mockResolvedValue({});

      const result = await verifyPayment(
        "user-123",
        "booking-123",
        orderId,
        paymentId,
        createSignature(orderId, paymentId)
      );

      expect(result.paymentStatus).toBe("CAPTURED");
      expect(result.bookingStatus).toBe("CONFIRMED");
      expect(result.refundRequired).toBe(false);

      expect(tx.booking.updateMany).toHaveBeenCalled();
      expect(tx.payment.update).toHaveBeenCalled();
    });

    test("should handle already processed payment idempotently", async () => {
      prisma.payment.findFirst.mockResolvedValue(makePayment());

      razorpay.payments.fetch.mockResolvedValue({
        order_id: orderId,
        amount: 100000,
        currency: "INR",
        status: "captured",
      });

      tx.payment.findUnique.mockResolvedValue(
        makePayment({
          status: "CAPTURED",
          providerPaymentId: paymentId,
          booking: makeBooking({
            status: "CONFIRMED",
            expiresAt: null,
          }),
        })
      );

      const result = await verifyPayment(
        "user-123",
        "booking-123",
        orderId,
        paymentId,
        createSignature(orderId, paymentId)
      );

      expect(result.alreadyProcessed).toBe(true);
      expect(result.paymentStatus).toBe("CAPTURED");
      expect(tx.payment.update).not.toHaveBeenCalled();
      expect(tx.booking.updateMany).not.toHaveBeenCalled();
    });

    test("should flag late payment for refund reconciliation", async () => {
      prisma.payment.findFirst.mockResolvedValue(makePayment());

      razorpay.payments.fetch.mockResolvedValue({
        order_id: orderId,
        amount: 100000,
        currency: "INR",
        status: "captured",
      });

      tx.payment.findUnique.mockResolvedValue(
        makePayment({
          booking: makeBooking({
            status: "EXPIRED",
            expiresAt: null,
          }),
        })
      );

      tx.payment.update.mockResolvedValue({});

      const result = await verifyPayment(
        "user-123",
        "booking-123",
        orderId,
        paymentId,
        createSignature(orderId, paymentId)
      );

      expect(result.paymentStatus).toBe("CAPTURED");
      expect(result.bookingStatus).toBe("EXPIRED");
      expect(result.refundRequired).toBe(true);

      expect(tx.booking.updateMany).not.toHaveBeenCalled();
    });

    test("should reject payment that is not captured", async () => {
      prisma.payment.findFirst.mockResolvedValue(makePayment());

      razorpay.payments.fetch.mockResolvedValue({
        order_id: orderId,
        amount: 100000,
        currency: "INR",
        status: "authorized",
      });

      await expect(
        verifyPayment(
          "user-123",
          "booking-123",
          orderId,
          paymentId,
          createSignature(orderId, paymentId)
        )
      ).rejects.toMatchObject({
        statusCode: 409,
      });
    });
  });
});
