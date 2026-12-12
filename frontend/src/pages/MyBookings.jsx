
import { useEffect, useState } from "react";
import { CalendarDays, MapPin, Ticket, XCircle } from "lucide-react";
import api from "../services/api";

const MyBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchBookings = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/bookings/me");
      setBookings(response.data.bookings || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load bookings."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
  const timer = setTimeout(() => {
    fetchBookings();
  }, 0);

  return () => clearTimeout(timer);
}, []);

  const cancelBooking = async (bookingId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this booking?"
    );

    if (!confirmed) return;

    setMessage("");

    try {
      const response = await api.post(
        `/bookings/${bookingId}/cancel`
      );

      setMessage(response.data.message || "Booking cancelled successfully.");
      await fetchBookings();
    } catch (err) {
      setMessage(
        err.response?.data?.message || "Unable to cancel booking."
      );
    }
  };

  const formatDate = (date) =>
    new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });

  return (
    <div className="min-h-screen bg-slate-950 px-5 py-10 text-white md:px-12">
      <div className="mx-auto max-w-6xl">

        <div className="mb-10">
          <p className="mb-3 font-semibold uppercase tracking-widest text-indigo-400">
            Your activity
          </p>

          <h1 className="text-4xl font-bold">
            My Bookings
          </h1>

          <p className="mt-3 text-slate-400">
            Manage your event tickets and booking history.
          </p>
        </div>

        {message && (
          <div className="mb-6 rounded-lg border border-indigo-500/30 bg-indigo-500/10 p-4 text-indigo-300">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-lg bg-red-500/10 p-4 text-red-400">
            {error}
          </div>
        )}

        {loading ? (
          <p className="py-16 text-center text-slate-400">
            Loading your bookings...
          </p>
        ) : bookings.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 py-16 text-center">
            <Ticket size={42} className="mx-auto mb-4 text-slate-500" />

            <h2 className="text-xl font-semibold">
              No bookings yet
            </h2>

            <p className="mt-2 text-slate-400">
              Explore upcoming events and book your first ticket.
            </p>
          </div>
        ) : (
          <div className="space-y-5">

            {bookings.map((booking) => {
              const eventStarted =
                new Date(booking.event.dateTime) <= new Date();

              const canCancel =
                booking.status === "CONFIRMED" && !eventStarted;

              return (
                <div
                  key={booking.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900 p-6"
                >
                  <div className="flex flex-col justify-between gap-5 md:flex-row">

                    <div className="flex-1">

                      <div className="mb-3 flex flex-wrap items-center gap-3">
                        <span className="rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-300">
                          {booking.event.category}
                        </span>

                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          booking.status === "CONFIRMED"
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-red-500/15 text-red-400"
                        }`}>
                          {booking.status}
                        </span>
                      </div>

                      <h2 className="text-2xl font-bold">
                        {booking.event.name}
                      </h2>

                      <div className="mt-4 space-y-3 text-sm text-slate-400">

                        <p className="flex items-center gap-2">
                          <MapPin size={17} />
                          {booking.event.venue}
                        </p>

                        <p className="flex items-center gap-2">
                          <CalendarDays size={17} />
                          {formatDate(booking.event.dateTime)}
                        </p>

                        <p className="flex items-center gap-2">
                          <Ticket size={17} />
                          {booking.tickets} ticket(s)
                        </p>

                      </div>
                    </div>

                    <div className="flex min-w-48 flex-col justify-between gap-4 border-t border-slate-800 pt-5 md:border-l md:border-t-0 md:pl-6 md:pt-0">

                      <div>
                        <p className="text-sm text-slate-500">
                          Total Amount
                        </p>

                        <p className="mt-1 text-3xl font-bold">
                          ₹{booking.totalPrice}
                        </p>

                        <p className="mt-2 text-xs text-slate-500">
                          Booking ID: {booking.id.slice(0, 8)}
                        </p>
                      </div>

                      {canCancel && (
                        <button
                          onClick={() => cancelBooking(booking.id)}
                          className="flex items-center justify-center gap-2 rounded-lg border border-red-500/40 px-4 py-2 text-sm font-semibold text-red-400 transition hover:bg-red-500/10"
                        >
                          <XCircle size={17} />
                          Cancel Booking
                        </button>
                      )}

                    </div>
                  </div>
                </div>
              );
            })}

          </div>
        )}

      </div>
    </div>
  );
};

export default MyBookings;
