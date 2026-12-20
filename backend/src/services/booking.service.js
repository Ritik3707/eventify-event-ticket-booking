
const prisma = require("../config/prisma");

// BOOK TICKETS
const bookTickets = async (userId, eventId, tickets) => {
  if (!Number.isInteger(tickets) || tickets < 1) {
    const error = new Error("Tickets must be a positive integer");
    error.statusCode = 400;
    throw error;
  }

  return await prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({
      where: { id: eventId }
    });

    if (!event) {
      const error = new Error("Event not found");
      error.statusCode = 404;
      throw error;
    }

    if (event.dateTime <= new Date()) {
      const error = new Error("Cannot book tickets for a past event");
      error.statusCode = 400;
      throw error;
    }

    if (event.availableSeats < tickets) {
      const error = new Error("Not enough seats available");
      error.statusCode = 409;
      throw error;
    }

    // Atomically reserve the requested seats
    const seatUpdate = await tx.event.updateMany({
      where: {
        id: eventId,
        availableSeats: { gte: tickets },
        dateTime: { gt: new Date() }
      },
      data: {
        availableSeats: { decrement: tickets }
      }
    });

    if (seatUpdate.count === 0) {
      const error = new Error("Seats are no longer available");
      error.statusCode = 409;
      throw error;
    }

    const booking = await tx.booking.create({
      data: {
        userId,
        eventId,
        tickets,
        totalPrice: event.price * tickets
      },
      include: {
        event: true
      }
    });

    return booking;
  });
};

// GET USER BOOKINGS
const getMyBookings = async (userId) => {
  return await prisma.booking.findMany({
    where: {
      userId
    },
    include: {
      event: true
    },
    orderBy: {
      bookedAt: "desc"
    }
  });
};



// CANCEL BOOKING
const cancelBooking = async (bookingId, userId) => {
  return await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });

    if (!booking) {
      const error = new Error("Booking not found");
      error.statusCode = 404;
      throw error;
    }

    if (booking.userId !== userId) {
      const error = new Error("You are not authorized to cancel this booking");
      error.statusCode = 403;
      throw error;
    }

    if (booking.status === "CANCELLED") {
      const error = new Error("Booking is already cancelled");
      error.statusCode = 409;
      throw error;
    }

    if (booking.event.dateTime <= new Date()) {
      const error = new Error("Booking cannot be cancelled after the event starts");
      error.statusCode = 400;
      throw error;
    }

    if (booking.status !== "PENDING") {
      const error = new Error(
        "Only pending bookings can be cancelled without a refund"
      );
      error.statusCode = 409;
      throw error;
    }

    const payment = await tx.payment.findFirst({
      where: { bookingId },
    });

    if (
      payment &&
      (payment.status === "CAPTURED" || payment.status === "REFUNDED")
    ) {
      const error = new Error(
        "Payment has been captured. Refund processing is required."
      );
      error.statusCode = 409;
      throw error;
    }

    // Atomically cancel only a pending booking
    const result = await tx.booking.updateMany({
      where: {
        id: bookingId,
        userId,
        status: "PENDING",
      },
      data: {
        status: "CANCELLED",
        expiresAt: null,
      },
    });

    if (result.count !== 1) {
      const error = new Error(
        "Booking status changed. Please refresh and try again."
      );
      error.statusCode = 409;
      throw error;
    }

    // Restore reserved seats exactly once
    await tx.event.update({
      where: { id: booking.eventId },
      data: {
        availableSeats: { increment: booking.tickets },
      },
    });

    return await tx.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });
  });
};

module.exports = {
  bookTickets,
  getMyBookings,
  cancelBooking
};