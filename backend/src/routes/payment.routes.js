
const express = require("express");
const router = express.Router();

const {
  createCheckout,
  verifyPayment,
} = require("../controllers/payment.controller");

const {
  handleWebhook,
} = require("../controllers/payment.webhook.controller");

const authenticateToken = require("../middleware/auth.middleware");

// Razorpay webhook (no JWT authentication)
router.post("/webhook", handleWebhook);

// Authenticated checkout
router.post(
  "/checkout/:eventId",
  authenticateToken,
  createCheckout
);

// Authenticated payment verification
router.post(
  "/verify",
  authenticateToken,
  verifyPayment
);

module.exports = router;
