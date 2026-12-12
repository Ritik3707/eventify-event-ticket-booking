
const bookingService = require("../services/booking.service");

// BOOK TICKETS
const bookTickets = async (req, res, next) => {
  try {
    const { tickets } = req.body;

    if (!Number.isInteger(tickets) || tickets < 1) {
      return res.status(400).json({
        message: "Tickets must be a positive integer"
      });
    }

    const booking = await bookingService.bookTickets(
      req.user.userId,
      req.params.id,
      tickets
    );

    return res.status(201).json({
      message: "Tickets booked successfully",
      booking
    });
  } catch (error) {
    next(error);
  }
};

// GET MY BOOKINGS
const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await bookingService.getMyBookings(
      req.user.userId
    );

    return res.status(200).json({
      count: bookings.length,
      bookings
    });
  } catch (error) {
    next(error);
  }
};

// CANCEL BOOKING
const cancelBooking = async (req, res, next) => {
  try {
    const booking = await bookingService.cancelBooking(
      req.params.id,
      req.user.userId
    );

    return res.status(200).json({
      message: "Booking cancelled successfully",
      booking
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  bookTickets,
  getMyBookings,
  cancelBooking
};
