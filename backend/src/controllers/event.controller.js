
const eventService = require("../services/event.service");

// CREATE EVENT
const createEvent = async (req, res, next) => {
  try {
    const {
      code,
      name,
      venue,
      category,
      subcategory,
      imageUrl,
      dateTime,
      price,
      totalSeats
    } = req.body;

    if (
      !code || !name || !venue || !category || !dateTime ||
      price === undefined || totalSeats === undefined
    ) {
      return res.status(400).json({
        message: "All event fields are required"
      });
    }

    const eventDate = new Date(dateTime);

    if (Number.isNaN(eventDate.getTime()) || eventDate <= new Date()) {
      return res.status(400).json({
        message: "Event date must be a valid future date"
      });
    }

    if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
      return res.status(400).json({
        message: "Price must be a valid non-negative number"
      });
    }

    if (!Number.isInteger(totalSeats) || totalSeats < 1) {
      return res.status(400).json({
        message: "Total seats must be a positive integer"
      });
    }

    if (
      subcategory !== undefined &&
      typeof subcategory !== "string"
    ) {
      return res.status(400).json({
        message: "Subcategory must be a string"
      });
    }

    if (
      imageUrl !== undefined &&
      imageUrl !== null &&
      typeof imageUrl !== "string"
    ) {
      return res.status(400).json({
        message: "Image URL must be a string"
      });
    }

    const event = await eventService.createEvent({
      code: code.trim(),
      name: name.trim(),
      venue: venue.trim(),
      category: category.trim(),
      subcategory: subcategory?.trim() || null,
      imageUrl: imageUrl?.trim() || null,
      dateTime,
      price,
      totalSeats
    });

    return res.status(201).json({
      message: "Event created successfully",
      event
    });
  } catch (error) {
    next(error);
  }
};

// GET UPCOMING EVENTS
const getUpcomingEvents = async (req, res, next) => {
  try {
    const events = await eventService.getUpcomingEvents();

    return res.status(200).json({
      count: events.length,
      events
    });
  } catch (error) {
    next(error);
  }
};

// SEARCH EVENTS
const searchEvents = async (req, res, next) => {
  try {
    const filters = {
      name: req.query.name,
      venue: req.query.venue,
      category: req.query.category,
      subcategory: req.query.subcategory,
      date: req.query.date,
      minPrice: req.query.minPrice,
      maxPrice: req.query.maxPrice
    };

    const events = await eventService.searchEvents(filters);

    return res.status(200).json({
      count: events.length,
      events
    });
  } catch (error) {
    next(error);
  }
};

// GET EVENT DETAILS
const getEventById = async (req, res, next) => {
  try {
    const event = await eventService.getEventById(req.params.id);

    return res.status(200).json({ event });
  } catch (error) {
    next(error);
  }
};

// UPDATE EVENT (ADMIN)
const updateEvent = async (req, res, next) => {
  try {
    const {
      subcategory,
      imageUrl
    } = req.body;

    if (
      subcategory !== undefined &&
      subcategory !== null &&
      typeof subcategory !== "string"
    ) {
      return res.status(400).json({
        message: "Subcategory must be a string"
      });
    }

    if (
      imageUrl !== undefined &&
      imageUrl !== null &&
      typeof imageUrl !== "string"
    ) {
      return res.status(400).json({
        message: "Image URL must be a string"
      });
    }

    const event = await eventService.updateEvent(
      req.params.id,
      {
        ...req.body,
        subcategory: subcategory?.trim() || subcategory,
        imageUrl: imageUrl?.trim() || imageUrl
      }
    );

    return res.status(200).json({
      message: "Event updated successfully",
      event
    });
  } catch (error) {
    next(error);
  }
};

// DELETE EVENT (ADMIN)
const deleteEvent = async (req, res, next) => {
  try {
    await eventService.deleteEvent(req.params.id);

    return res.status(200).json({
      message: "Event deleted successfully"
    });
  } catch (error) {
    next(error);
  }
};

// ADD SEATS (ADMIN)
const addSeats = async (req, res, next) => {
  try {
    const { seats } = req.body;

    if (!Number.isInteger(seats) || seats < 1) {
      return res.status(400).json({
        message: "Seats must be a positive integer"
      });
    }

    const event = await eventService.addSeats(
      req.params.id,
      seats
    );

    return res.status(200).json({
      message: "Seats added successfully",
      event
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createEvent,
  getUpcomingEvents,
  searchEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  addSeats
};
