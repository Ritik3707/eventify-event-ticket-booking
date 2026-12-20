
const paymentService = require("../services/payment.service");

const createCheckout = async (req, res, next) => {
  try {
    const { tickets } = req.body;

    if (!Number.isInteger(tickets) || tickets < 1) {
      return res.status(400).json({
        message: "Tickets must be a positive integer",
      });
    }

    const checkout = await paymentService.createCheckout(
      req.user.userId,
      req.params.eventId,
      tickets
    );

    return res.status(201).json({
      message: "Checkout created successfully",
      checkout,
    });
  } catch (error) {
    next(error);
  }
};

const verifyPayment = async (req, res, next) => {
  try {
    const {
      bookingId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      !bookingId ||
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        message: "All payment verification fields are required",
      });
    }

    const result = await paymentService.verifyPayment(
      req.user.userId,
      bookingId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createCheckout,
  verifyPayment,
};
