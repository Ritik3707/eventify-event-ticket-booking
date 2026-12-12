
const prisma = require("../config/prisma");

// CREATE EVENT
const createEvent = async (eventData) => {
  try {
    return await prisma.event.create({
      data: {
        code: eventData.code,
        name: eventData.name,
        venue: eventData.venue,
        category: eventData.category,
        subcategory: eventData.subcategory || null,
        imageUrl: eventData.imageUrl || null,
        dateTime: new Date(eventData.dateTime),
        price: eventData.price,
        totalSeats: eventData.totalSeats,
        availableSeats: eventData.totalSeats
      }
    });
  } catch (error) {
    if (error.code === "P2002") {
      const customError = new Error("Event code already exists");
      customError.statusCode = 409;
      throw customError;
    }
    throw error;
  }
};

// GET UPCOMING EVENTS
const getUpcomingEvents = async () => {
  return await prisma.event.findMany({
    where: {
      dateTime: { gt: new Date() }
    },
    orderBy: { dateTime: "asc" }
  });
};

// SEARCH EVENTS
const searchEvents = async (filters) => {
  const where = {
    dateTime: { gt: new Date() }
  };

  if (filters.name) {
    where.name = { contains: filters.name };
  }

  if (filters.venue) {
    where.venue = { contains: filters.venue };
  }

  if (filters.category) {
    where.category = { contains: filters.category };
  }

  if (filters.subcategory) {
    where.subcategory = { contains: filters.subcategory };
  }

  if (filters.date) {
    const startDate = new Date(filters.date);

    if (Number.isNaN(startDate.getTime())) {
      const error = new Error("Invalid date filter");
      error.statusCode = 400;
      throw error;
    }

    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);

    where.dateTime = {
      gte: startDate,
      lt: endDate,
      gt: new Date()
    };
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    where.price = {};

    if (filters.minPrice !== undefined) {
      where.price.gte = Number(filters.minPrice);
    }

    if (filters.maxPrice !== undefined) {
      where.price.lte = Number(filters.maxPrice);
    }

    if (
      Object.values(where.price).some(
        (value) => !Number.isFinite(value) || value < 0
      )
    ) {
      const error = new Error("Invalid price filter");
      error.statusCode = 400;
      throw error;
    }

    if (
      where.price.gte !== undefined &&
      where.price.lte !== undefined &&
      where.price.gte > where.price.lte
    ) {
      const error = new Error("Minimum price cannot exceed maximum price");
      error.statusCode = 400;
      throw error;
    }
  }

  return await prisma.event.findMany({
    where,
    orderBy: { dateTime: "asc" }
  });
};

// GET EVENT BY ID
const getEventById = async (id) => {
  const event = await prisma.event.findUnique({
    where: { id }
  });

  if (!event) {
    const error = new Error("Event not found");
    error.statusCode = 404;
    throw error;
  }

  return event;
};

// UPDATE EVENT
const updateEvent = async (id, eventData) => {
  await getEventById(id);

  const data = {};

  const allowedFields = [
    "name",
    "venue",
    "category",
    "subcategory",
    "imageUrl",
    "dateTime",
    "price",
    "totalSeats"
  ];

  for (const field of allowedFields) {
    if (eventData[field] !== undefined) {
      data[field] = eventData[field];
    }
  }

  if (data.dateTime !== undefined) {
    const date = new Date(data.dateTime);

    if (Number.isNaN(date.getTime()) || date <= new Date()) {
      const error = new Error("Event date must be a valid future date");
      error.statusCode = 400;
      throw error;
    }

    data.dateTime = date;
  }

  if (
    data.price !== undefined &&
    (!Number.isFinite(data.price) || data.price < 0)
  ) {
    const error = new Error("Price must be a valid non-negative number");
    error.statusCode = 400;
    throw error;
  }

  if (
    data.totalSeats !== undefined &&
    (!Number.isInteger(data.totalSeats) || data.totalSeats < 1)
  ) {
    const error = new Error("Total seats must be a positive integer");
    error.statusCode = 400;
    throw error;
  }

  if (data.totalSeats !== undefined) {
    const currentEvent = await getEventById(id);
    const bookedSeats =
      currentEvent.totalSeats - currentEvent.availableSeats;

    if (data.totalSeats < bookedSeats) {
      const error = new Error("Total seats cannot be less than booked seats");
      error.statusCode = 400;
      throw error;
    }

    data.availableSeats = data.totalSeats - bookedSeats;
  }

  return await prisma.event.update({
    where: { id },
    data
  });
};

// DELETE EVENT
const deleteEvent = async (id) => {
  await getEventById(id);

  return await prisma.event.delete({
    where: { id }
  });
};

// ADD MORE SEATS
const addSeats = async (id, seats) => {
  if (!Number.isInteger(seats) || seats < 1) {
    const error = new Error("Seats must be a positive integer");
    error.statusCode = 400;
    throw error;
  }

  await getEventById(id);

  return await prisma.event.update({
    where: { id },
    data: {
      totalSeats: { increment: seats },
      availableSeats: { increment: seats }
    }
  });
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
