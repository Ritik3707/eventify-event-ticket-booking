
const express = require("express");

const {
  getMyBookings,
  cancelBooking
} = require("../controllers/booking.controller");

const authenticateToken = require("../middleware/auth.middleware");

const router = express.Router();

// Get logged-in user's bookings
router.get("/me", authenticateToken, getMyBookings);

// Cancel a booking
router.post("/:id/cancel", authenticateToken, cancelBooking);

module.exports = router;
