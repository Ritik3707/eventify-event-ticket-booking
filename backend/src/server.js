
require("dotenv").config();

const app = require("./app");

const {
  startBookingExpiryWorker,
  stopBookingExpiryWorker,
} = require("./services/booking-expiry.service");

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);

  // Start automatic booking expiry worker
  startBookingExpiryWorker();
});

// Graceful shutdown
const shutdown = () => {
  console.log("Shutting down Eventify server...");

  stopBookingExpiryWorker();

  server.close(() => {
    console.log("Server closed.");
    process.exit(0);
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
