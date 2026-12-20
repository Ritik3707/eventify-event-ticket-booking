
const prisma = require("../config/prisma");

const expirePendingBookings = async () => {
  const now = new Date();

  // Find bookings whose payment window has expired
  const expiredBookings = await prisma.booking.findMany({
    where: {
      status: "PENDING",
      expiresAt: {
        not: null,
        lte: now,
      },
    },
    select: {
      id: true,
      eventId: true,
      tickets: true,
    },
  });

  let expiredCount = 0;

  // Process each booking in its own transaction
  for (const booking of expiredBookings) {
    await prisma.$transaction(async (tx) => {
      // Only one worker can expire and release this booking
      const result = await tx.booking.updateMany({
        where: {
          id: booking.id,
          status: "PENDING",
          expiresAt: {
            not: null,
            lte: now,
          },
        },
        data: {
          status: "EXPIRED",
        },
      });

      // Release seats only if this worker expired the booking
      if (result.count === 1) {
        await tx.event.update({
          where: {
            id: booking.eventId,
          },
          data: {
            availableSeats: {
              increment: booking.tickets,
            },
          },
        });

        expiredCount++;
      }
    });
  }

  return expiredCount;
};

// Start automatic expiry worker
let expiryInterval = null;
let isRunning = false;

const startBookingExpiryWorker = () => {
  if (expiryInterval) {
    return;
  }

  const runExpiryCheck = async () => {
    if (isRunning) {
      return;
    }

    isRunning = true;

    try {
      const count = await expirePendingBookings();

      if (count > 0) {
        console.log(
          `Booking expiry worker: ${count} booking(s) expired and seats released.`
        );
      }
    } catch (error) {
      console.error("Booking expiry worker error:", error);
    } finally {
      isRunning = false;
    }
  };

  // Run once immediately
  runExpiryCheck();

  // Check every 30 seconds
  expiryInterval = setInterval(runExpiryCheck, 30 * 1000);

  console.log("Booking expiry worker started.");
};

const stopBookingExpiryWorker = () => {
  if (expiryInterval) {
    clearInterval(expiryInterval);
    expiryInterval = null;
  }
};

module.exports = {
  expirePendingBookings,
  startBookingExpiryWorker,
  stopBookingExpiryWorker,
};
