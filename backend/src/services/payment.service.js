
const crypto = require("crypto");
const prisma = require("../config/prisma");
const razorpay = require("../config/razorpay");

// Convert rupees to paise safely
const toPaise = (amount) => {
  const paise = Number(amount.mul(100).toFixed(0));

  if (!Number.isSafeInteger(paise) || paise <= 0) {
    const error = new Error("Invalid booking amount");
    error.statusCode = 400;
    throw error;
  }

  return paise;
};

// Extract safe Razorpay error details
const getRazorpayErrorDetails = (error) => {
  const details =
    error?.error ||
    error?.response?.body?.error ||
    {};

  return {
    statusCode:
      error?.statusCode ||
      error?.response?.statusCode ||
      error?.response?.status ||
      null,
    code: details.code || error?.code || null,
    description:
      details.description ||
      error?.description ||
      error?.message ||
      "Unknown Razorpay error",
    field: details.field || null,
    source: details.source || null,
    reason: details.reason || null,
  };
};

// Release reserved seats exactly once
const expireBookingAndReleaseSeats = async (
  bookingId,
  eventId,
  tickets
) => {
  await prisma.$transaction(async (tx) => {
    const result = await tx.booking.updateMany({
      where: {
        id: bookingId,
        status: "PENDING",
      },
      data: {
        status: "EXPIRED",
        expiresAt: null,
      },
    });

    if (result.count === 1) {
      await tx.event.update({
        where: { id: eventId },
        data: {
          availableSeats: {
            increment: tickets,
          },
        },
      });
    }
  });
};

// Cleanup without hiding the original error
const safelyReleaseBooking = async (booking) => {
  try {
    await expireBookingAndReleaseSeats(
      booking.id,
      booking.eventId,
      booking.tickets
    );
  } catch (cleanupError) {
    console.error(
      "BOOKING CLEANUP ERROR:",
      cleanupError.message
    );
  }
};

// STEP 1: Create Razorpay Checkout
const createCheckout = async (userId, eventId, tickets) => {
  if (!Number.isInteger(tickets) || tickets < 1) {
    const error = new Error(
      "Tickets must be a positive integer"
    );
    error.statusCode = 400;
    throw error;
  }

  const booking = await prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      const error = new Error("Event not found");
      error.statusCode = 404;
      throw error;
    }

    if (event.dateTime <= new Date()) {
      const error = new Error(
        "Cannot book tickets for a past event"
      );
      error.statusCode = 400;
      throw error;
    }

    const totalPrice = event.price.mul(tickets);
    toPaise(totalPrice);

    const seatUpdate = await tx.event.updateMany({
      where: {
        id: eventId,
        availableSeats: { gte: tickets },
        dateTime: { gt: new Date() },
      },
      data: {
        availableSeats: {
          decrement: tickets,
        },
      },
    });

    if (seatUpdate.count !== 1) {
      const error = new Error(
        "Seats are no longer available"
      );
      error.statusCode = 409;
      throw error;
    }

    return tx.booking.create({
      data: {
        userId,
        eventId,
        tickets,
        totalPrice,
        status: "PENDING",
        expiresAt: new Date(
          Date.now() + 10 * 60 * 1000
        ),
      },
    });
  });

  // Create Razorpay order
  let order;

  try {
    const amountPaise = toPaise(booking.totalPrice);

    if (
      !process.env.RAZORPAY_KEY_ID ||
      !process.env.RAZORPAY_KEY_SECRET
    ) {
      throw new Error(
        "Razorpay credentials are missing"
      );
    }

    order = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: `booking_${booking.id}`,
      notes: {
        bookingId: booking.id,
        userId,
      },
    });

  } catch (error) {
    console.error(
      "RAZORPAY ORDER CREATION FAILED:",
      getRazorpayErrorDetails(error)
    );

    await safelyReleaseBooking(booking);

    const checkoutError = new Error(
      "Unable to create Razorpay order. Check backend logs."
    );

    checkoutError.statusCode = 502;
    throw checkoutError;
  }

  // Save payment record
  try {
    await prisma.payment.create({
      data: {
        bookingId: booking.id,
        provider: "RAZORPAY",
        providerOrderId: order.id,
        amount: booking.totalPrice,
        currency: "INR",
        status: "INITIATED",
      },
    });

  } catch (error) {
    console.error(
      "PAYMENT DATABASE SAVE FAILED:",
      error.message
    );

    await safelyReleaseBooking(booking);

    const paymentError = new Error(
      "Unable to save payment details. Please try again."
    );

    paymentError.statusCode = 502;
    throw paymentError;
  }

  return {
    bookingId: booking.id,
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: process.env.RAZORPAY_KEY_ID,
  };
};

// STEP 2: Verify Razorpay Payment
const verifyPayment = async (
  userId,
  bookingId,
  orderId,
  paymentId,
  signature
) => {
  if (
    !bookingId ||
    !orderId ||
    !paymentId ||
    typeof signature !== "string" ||
    !/^[a-f0-9]{64}$/i.test(signature)
  ) {
    const error = new Error(
      "Invalid payment verification details"
    );
    error.statusCode = 400;
    throw error;
  }

  // Verify Razorpay Checkout signature
  const expectedSignature = crypto
    .createHmac(
      "sha256",
      process.env.RAZORPAY_KEY_SECRET
    )
    .update(`${orderId}|${paymentId}`)
    .digest();

  const receivedSignature = Buffer.from(
    signature,
    "hex"
  );

  if (
    receivedSignature.length !==
      expectedSignature.length ||
    !crypto.timingSafeEqual(
      receivedSignature,
      expectedSignature
    )
  ) {
    const error = new Error(
      "Invalid payment signature"
    );
    error.statusCode = 400;
    throw error;
  }

  // Find payment and verify booking ownership
  const payment = await prisma.payment.findFirst({
    where: {
      providerOrderId: orderId,
      bookingId,
      provider: "RAZORPAY",
      booking: {
        userId,
      },
    },
    include: {
      booking: true,
    },
  });

  if (!payment) {
    const error = new Error(
      "Payment or booking not found"
    );
    error.statusCode = 404;
    throw error;
  }

  // Prevent a different payment ID from replacing an existing one
  if (
    payment.providerPaymentId &&
    payment.providerPaymentId !== paymentId
  ) {
    const error = new Error(
      "Another payment is already associated with this order"
    );
    error.statusCode = 409;
    throw error;
  }

  // Verify payment directly with Razorpay API
  let razorpayPayment;

  try {
    razorpayPayment =
      await razorpay.payments.fetch(paymentId);

  } catch (error) {
    console.error(
      "RAZORPAY PAYMENT FETCH FAILED:",
      getRazorpayErrorDetails(error)
    );

    const fetchError = new Error(
      "Unable to verify payment with Razorpay"
    );

    fetchError.statusCode = 502;
    throw fetchError;
  }

  if (
    razorpayPayment.order_id !== orderId ||
    razorpayPayment.amount !==
      toPaise(payment.amount) ||
    razorpayPayment.currency !== payment.currency
  ) {
    const error = new Error(
      "Payment amount, currency or order mismatch"
    );
    error.statusCode = 400;
    throw error;
  }

  if (razorpayPayment.status !== "captured") {
    const error = new Error(
      "Payment has not been captured yet"
    );
    error.statusCode = 409;
    throw error;
  }

  // Confirm booking and update payment atomically
  const result = await prisma.$transaction(
    async (tx) => {
      const currentPayment =
        await tx.payment.findUnique({
          where: { id: payment.id },
          include: { booking: true },
        });

      if (!currentPayment) {
        const error = new Error(
          "Payment record not found"
        );
        error.statusCode = 404;
        throw error;
      }

      if (
        currentPayment.status === "CAPTURED" ||
        currentPayment.status === "REFUNDED"
      ) {
        return {
          paymentStatus: currentPayment.status,
          bookingStatus:
            currentPayment.booking.status,
          alreadyProcessed: true,
          refundRequired:
            currentPayment.failureReason ===
            "Late payment: refund/reconciliation required",
        };
      }

      const booking = currentPayment.booking;

      const isValidBooking =
        booking.status === "PENDING" &&
        booking.expiresAt &&
        booking.expiresAt > new Date();

      if (isValidBooking) {
        const confirmation =
          await tx.booking.updateMany({
            where: {
              id: booking.id,
              status: "PENDING",
              expiresAt: { gt: new Date() },
            },
            data: {
              status: "CONFIRMED",
              expiresAt: null,
            },
          });

        if (confirmation.count !== 1) {
          const error = new Error(
            "Booking confirmation conflict. Please retry verification."
          );
          error.statusCode = 409;
          throw error;
        }
      }

      await tx.payment.update({
        where: { id: currentPayment.id },
        data: {
          providerPaymentId: paymentId,
          status: "CAPTURED",
          paidAt: new Date(),
          failureReason: isValidBooking
            ? null
            : "Late payment: refund/reconciliation required",
        },
      });

      return {
        paymentStatus: "CAPTURED",
        bookingStatus: isValidBooking
          ? "CONFIRMED"
          : booking.status,
        alreadyProcessed: false,
        refundRequired: !isValidBooking,
      };
    }
  );

  return {
    message: result.refundRequired
      ? "Payment received but booking expired. Refund reconciliation is required."
      : "Payment verified and booking confirmed successfully.",
    ...result,
  };
};

module.exports = {
  createCheckout,
  verifyPayment,
};
