
const express = require("express");

const {
  getMyBookings,
  cancelBooking
} = require("../controllers/booking.controller");

const authenticateToken = require("../middleware/auth.middleware");

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Bookings
 *   description: Ticket booking and cancellation management
 */

/**
 * @swagger
 * /api/bookings/me:
 *   get:
 *     summary: Get logged-in user's bookings
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User bookings retrieved successfully
 *       401:
 *         description: Authentication required
 *       500:
 *         description: Internal server error
 */
router.get("/me", authenticateToken, getMyBookings);

/**
 * @swagger
 * /api/bookings/{id}/cancel:
 *   post:
 *     summary: Cancel a booking
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Booking ID
 *     responses:
 *       200:
 *         description: Booking cancelled successfully
 *       400:
 *         description: Booking cannot be cancelled after the event starts
 *       401:
 *         description: Authentication required
 *       403:
 *         description: You are not authorized to cancel this booking
 *       404:
 *         description: Booking not found
 *       409:
 *         description: Booking already cancelled or concurrent cancellation conflict
 *       500:
 *         description: Internal server error
 */
router.post("/:id/cancel", authenticateToken, cancelBooking);

module.exports = router;
