
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const swaggerUi = require("swagger-ui-express");
const paymentRoutes = require("./routes/payment.routes");
const swaggerSpec = require("./config/swagger");

const {
  generalLimiter,
  authLimiter,
} = require("./middleware/rateLimit.middleware");

const authRoutes = require("./routes/auth.routes");
const eventRoutes = require("./routes/event.routes");
const bookingRoutes = require("./routes/booking.routes");

const app = express();

// Trust proxy only when explicitly enabled behind a trusted reverse proxy
if (process.env.TRUST_PROXY === "true") {
  app.set("trust proxy", 1);
}

// Security headers
app.use(helmet());

// CORS configuration
const allowedOrigins = (
  process.env.CLIENT_URL || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests without Origin (Postman, server-to-server, etc.)
    if (!origin) {
      return callback(null, true);
    }

    const normalizedOrigin = origin.replace(/\/$/, "");

   const isDevelopment = process.env.NODE_ENV !== "production";

if (
  allowedOrigins.includes(normalizedOrigin) ||
  (isDevelopment && normalizedOrigin === "http://localhost:5000")
) {
  return callback(null, true);
}

    const error = new Error("Origin not allowed by CORS");
    error.statusCode = 403;

    return callback(error);
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));

// Razorpay webhook: preserve raw body for signature verification
app.use(
  "/api/payments/webhook",
  express.raw({
    type: "application/json",
    limit: "10kb",
  })
);

// Request parsing with payload size limit
app.use(express.json({ limit: "10kb" }));

// HTTP request logging
app.use(morgan("dev"));

// API Documentation
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Rate limiting outside the test environment
if (process.env.NODE_ENV !== "test") {
  app.use("/api", generalLimiter);
  app.use("/api/auth", authLimiter);
}

// Payment routes
app.use("/api/payments", paymentRoutes);

// Health Check
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "Eventify API is running",
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/bookings", bookingRoutes);

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    message: "API route not found",
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  const isProduction = process.env.NODE_ENV === "production";

  // Handle malformed JSON
  if (
    err instanceof SyntaxError &&
    err.status === 400 &&
    "body" in err
  ) {
    return res.status(400).json({
      message: "Invalid JSON request body",
    });
  }

  const statusCode = err.statusCode || 500;

  // Log unexpected server errors
  if (statusCode >= 500) {
    console.error("SERVER ERROR:", err);
  }

  return res.status(statusCode).json({
    message:
      statusCode >= 500 && isProduction
        ? "Internal server error"
        : err.message || "Internal server error",

    ...(!isProduction && { stack: err.stack }),
  });
});

module.exports = app;
