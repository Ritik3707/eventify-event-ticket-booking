const express = require("express");

const {
  createEvent,
  getUpcomingEvents,
  searchEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  addSeats
} = require("../controllers/event.controller");

const {
  bookTickets
} = require("../controllers/booking.controller");

const authenticateToken = require("../middleware/auth.middleware");
const authorizeAdmin = require("../middleware/admin.middleware");

const router = express.Router();

// Search events
router.get("/search", authenticateToken, searchEvents);

// Get upcoming events
router.get("/", authenticateToken, getUpcomingEvents);

// Create event - Admin only
router.post(
  "/",
  authenticateToken,
  authorizeAdmin,
  createEvent
);
// Book event tickets
router.post(
  "/:id/book",
  authenticateToken,
  bookTickets
);
// Add seats - Admin only
router.post(
  "/:id/add-seats",
  authenticateToken,
  authorizeAdmin,
  addSeats
);

// Update event - Admin only
router.put(
  "/:id",
  authenticateToken,
  authorizeAdmin,
  updateEvent
);

// Delete event - Admin only
router.delete(
  "/:id",
  authenticateToken,
  authorizeAdmin,
  deleteEvent
);

// Get event details
router.get("/:id", authenticateToken, getEventById);

module.exports = router;