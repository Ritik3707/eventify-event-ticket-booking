
const crypto = require("crypto");
const prisma = require("../config/prisma");

const handleWebhook = async (req, res, next) => {
  try {
    const signature = req.headers["x-razorpay-signature"];
    const eventId = req.headers["x-razorpay-event-id"];
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

    // Validate raw request body
    if (!Buffer.isBuffer(req.body)) {
      return res.status(400).json({ message: "Invalid webhook body" });
    }

    if (!signature || !eventId || !webhookSecret) {
      return res.status(400).json({
        message: "Missing webhook configuration or headers",
      });
    }

    // Verify Razorpay signature
    if (!/^[a-f0-9]{64}$/i.test(signature)) {
      return res.status(400).json({ message: "Invalid signature format" });
    }

    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(req.body)
      .digest();

    const receivedSignature = Buffer.from(signature, "hex");

    if (
      receivedSignature.length !== expectedSignature.length ||
      !crypto.timingSafeEqual(receivedSignature, expectedSignature)
    ) {
      return res.status(400).json({ message: "Invalid webhook signature" });
    }

    const payload = JSON.parse(req.body.toString("utf8"));
    const eventType = payload.event;

    const supportedEvents = [
      "payment.captured",
      "payment.failed",
    ];

    if (!supportedEvents.includes(eventType)) {
      return res.status(200).json({ message: "Event ignored" });
    }

    // Extract Razorpay order and payment information
    const paymentEntity = payload.payload?.payment?.entity;
    const orderId = paymentEntity?.order_id;
    const paymentId = paymentEntity?.id;

    if (!orderId || !paymentId) {
      return res.status(400).json({
        message: "Razorpay order or payment ID is missing",
      });
    }

    // Process event and state changes atomically
    await prisma.$transaction(async (tx) => {
      await tx.webhookEvent.create({
        data: {
          providerEventId: eventId,
          eventType,
          status: "RECEIVED",
        },
      });

      const payment = await tx.payment.findUnique({
        where: { providerOrderId: orderId },
        include: { booking: true },
      });

      // Event is unrelated to our application
      if (!payment) {
        await tx.webhookEvent.update({
          where: { providerEventId: eventId },
          data: {
            status: "IGNORED",
            processedAt: new Date(),
          },
        });
        return;
      }

      // Validate amount and currency
      if (
        paymentEntity?.amount !== undefined &&
        Number(paymentEntity.amount) !==
          payment.amount.mul(100).toNumber()
      ) {
        throw new Error("Webhook payment amount mismatch");
      }

      if (
        paymentEntity?.currency &&
        paymentEntity.currency !== payment.currency
      ) {
        throw new Error("Webhook currency mismatch");
      }

      // Prevent a different payment ID from being attached to this order
      if (
        payment.providerPaymentId &&
        payment.providerPaymentId !== paymentId
      ) {
        throw new Error("Payment ID mismatch for this order");
      }

      if (eventType === "payment.failed") {
        // Do not overwrite a successfully captured payment
        if (
          payment.status !== "CAPTURED" &&
          payment.status !== "REFUNDED"
        ) {
          await tx.payment.update({
            where: { id: payment.id },
            data: {
              providerPaymentId: paymentId,
              status: "FAILED",
              failureReason:
                paymentEntity?.error_description ||
                paymentEntity?.error_reason ||
                "Payment failed",
            },
          });
        }
      }

      if (eventType === "payment.captured") {
        // Idempotency: do not process an already captured payment again
        if (
          payment.status !== "CAPTURED" &&
          payment.status !== "REFUNDED"
        ) {
          const now = new Date();

          // Confirm only if the booking is still pending and unexpired
          const confirmation = await tx.booking.updateMany({
            where: {
              id: payment.bookingId,
              status: "PENDING",
              expiresAt: { gt: now },
            },
            data: {
              status: "CONFIRMED",
              expiresAt: null,
            },
          });

          const latestBooking = await tx.booking.findUnique({
            where: { id: payment.bookingId },
          });

          if (!latestBooking) {
            throw new Error("Associated booking not found");
          }

          const bookingConfirmed =
            confirmation.count === 1 ||
            latestBooking.status === "CONFIRMED";

          // Always record the captured payment.
          // If booking could not be confirmed, flag for refund reconciliation.
          await tx.payment.update({
            where: { id: payment.id },
            data: {
              providerPaymentId: paymentId,
              status: "CAPTURED",
              paidAt: now,
              failureReason: bookingConfirmed
                ? null
                : "Late payment: refund/reconciliation required",
            },
          });
        }
      }

      await tx.webhookEvent.update({
        where: { providerEventId: eventId },
        data: {
          status: "PROCESSED",
          processedAt: new Date(),
        },
      });
    });

    return res.status(200).json({
      message: "Webhook processed successfully",
      eventType,
    });
  } catch (error) {
    // Duplicate Razorpay event: acknowledge without reprocessing
    if (error.code === "P2002") {
      return res.status(200).json({
        message: "Duplicate event ignored",
      });
    }

    next(error);
  }
};

module.exports = { handleWebhook };
