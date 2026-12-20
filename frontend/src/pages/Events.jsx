
import { useCallback , useEffect, useState } from "react";
import {
  CalendarDays,
  MapPin,
  Ticket,
  Search,
  ArrowRight,
  Music,
  Trophy,
  Laptop,
  GraduationCap,
  Sparkles,
  X,
} from "lucide-react";
import api from "../services/api";

const categories = [
  { name: "All", icon: Sparkles },
  { name: "Technology", icon: Laptop },
  { name: "Music", icon: Music },
  { name: "Sports", icon: Trophy },
  { name: "Education", icon: GraduationCap },
  { name: "Entertainment", icon: Ticket },
];

const subcategoryOptions = {
  Sports: [
    "Cricket",
    "Basketball",
    "Football",
    "Badminton",
    "Volleyball",
    "Athletics",
    "Tennis",
  ],
  Technology: [
    "Tech Conference",
    "AI Summit",
    "Coding Competition",
    "Startup Expo",
    "Hackathon",
  ],
  Music: [
    "Live Concert",
    "DJ Night",
    "Classical Music",
    "Music Festival",
    "Band Performance",
  ],
  Education: [
    "Workshop",
    "Seminar",
    "Hackathon",
    "Career Fair",
    "Bootcamp",
  ],
  Entertainment: [
    "Cultural Fest",
    "Stand-up Comedy",
    "Dance Show",
    "Movie Screening",
    "Talent Show",
  ],
};

const eventImages = {
  technology:
    "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=900&auto=format&fit=crop&q=80",

  music:
    "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=900&auto=format&fit=crop&q=80",

  cricket:
    "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=900&auto=format&fit=crop&q=80",

  basketball:
    "https://images.unsplash.com/photo-1546519638-68e109498ffc?w=900&auto=format&fit=crop&q=80",

  football:
    "https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=900&auto=format&fit=crop&q=80",

  badminton:
    "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=900&auto=format&fit=crop&q=80",

  volleyball:
    "https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?w=900&auto=format&fit=crop&q=80",

  athletics:
    "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=900&auto=format&fit=crop&q=80",

  tennis:
    "https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?w=900&auto=format&fit=crop&q=80",

  sports:
    "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=900&auto=format&fit=crop&q=80",

  education:
    "https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=900&auto=format&fit=crop&q=80",

  entertainment:
    "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=900&auto=format&fit=crop&q=80",

  default:
    "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=900&auto=format&fit=crop&q=80",
};

const getEventImage = (event) => {
  if (event.imageUrl) {
    return event.imageUrl;
  }

  const subcategory = (event.subcategory || "").toLowerCase();

  if (eventImages[subcategory]) {
    return eventImages[subcategory];
  }

  return (
    eventImages[event.category?.toLowerCase()] ||
    eventImages.default
  );
};

const Events = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [subcategory, setSubcategory] = useState("");
  const [ticketCounts, setTicketCounts] = useState({});
  const [message, setMessage] = useState("");

  const fetchEvents = useCallback(async (
    applyFilters = false,
    searchTerm = search,
    selectedCategory = category
  ) => {
    setLoading(true);
    setError("");

    try {
      const response = applyFilters
        ? await api.get("/events/search", {
            params: {
              name: searchTerm,
              category: selectedCategory,
            },
          })
        : await api.get("/events");

      setEvents(response.data.events || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load events."
      );
    } finally {
      setLoading(false);
    }
  }, [search, category]);
useEffect(() => {
  const timer = setTimeout(() => {
    fetchEvents(false, "", "");
  }, 0);

  return () => clearTimeout(timer);
}, [fetchEvents]);
  const handleSearch = (e) => {
    e.preventDefault();
    fetchEvents(true);
  };

  const handleCategory = (selectedCategory) => {
    const nextCategory =
      selectedCategory === "All" ? "" : selectedCategory;

    setCategory(nextCategory);
    setSubcategory("");

    fetchEvents(true, search, nextCategory);
  };

  const handleSubcategory = (selectedSubcategory) => {
    setSubcategory(
      selectedSubcategory === subcategory
        ? ""
        : selectedSubcategory
    );
  };

   const clearFilters = () => {
    setSearch("");
    setCategory("");
    setSubcategory("");
    fetchEvents(false, "", "");
  };

  const handleBooking = async (eventId) => {
  const tickets = Number(ticketCounts[eventId] || 1);

  if (!Number.isInteger(tickets) || tickets < 1) {
    setMessage("Please enter a valid ticket quantity.");
    return;
  }

  try {
    setMessage("Creating secure checkout...");

    const response = await api.post(
      `/payments/checkout/${eventId}`,
      { tickets }
    );

    const checkout = response.data.checkout;

    if (!window.Razorpay) {
      throw new Error("Razorpay Checkout failed to load. Please refresh the page.");
    }

    const options = {
      key: checkout.keyId,
      amount: checkout.amount,
      currency: checkout.currency,
      name: "Eventify",
      description: "Event Ticket Booking",
      order_id: checkout.orderId,

      handler: async function (paymentResponse) {
        try {
          setMessage("Payment received. Verifying payment...");

          const verifyResponse = await api.post("/payments/verify", {
            bookingId: checkout.bookingId,
            razorpay_order_id: paymentResponse.razorpay_order_id,
            razorpay_payment_id: paymentResponse.razorpay_payment_id,
            razorpay_signature: paymentResponse.razorpay_signature,
          });

          setMessage(
            verifyResponse.data.message || "Payment verified successfully!"
          );

          fetchEvents(
            Boolean(search || category),
            search,
            category
          );
        } catch (error) {
          setMessage(
            error.response?.data?.message ||
            "Payment verification pending. Please check My Bookings."
          );
        }
      },

      modal: {
        ondismiss: function () {
          setMessage("Checkout closed. Your booking is pending payment.");
        },
      },

      theme: {
        color: "#2563eb",
      },
    };

    const razorpayCheckout = new window.Razorpay(options);

    razorpayCheckout.on("payment.failed", function (paymentResponse) {
      setMessage(
        paymentResponse.error?.description || "Payment failed. Please try again."
      );
    });

    razorpayCheckout.open();
  } catch (err) {
    setMessage(
      err.response?.data?.message ||
      err.message ||
      "Unable to start checkout."
    );
  }
};


  const formatDate = (date) => {
    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const filteredEvents = events.filter((event) => {
    if (!subcategory) return true;

    return (
      (event.subcategory || "").toLowerCase() ===
      subcategory.toLowerCase()
    );
  });

  const currentSubcategories = subcategoryOptions[category] || [];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">

      {/* Hero Section */}
      <section className="px-5 pt-8 md:px-12">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-indigo-950">

          <div
            className="absolute inset-0 bg-cover bg-center opacity-45"
            style={{
              backgroundImage:
                "url('https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1800&auto=format&fit=crop&q=85')",
            }}
          />

          <div className="absolute inset-0 bg-gradient-to-r from-indigo-950 via-indigo-950/85 to-transparent" />

          <div className="relative z-10 max-w-2xl px-6 py-16 md:px-14 md:py-24">

            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-indigo-100 backdrop-blur">
              <Sparkles size={16} />
              Discover unforgettable experiences
            </div>

            <h1 className="text-4xl font-extrabold leading-tight text-white md:text-6xl">
              Discover Events.
              <span className="block text-indigo-300">
                Create Memories.
              </span>
            </h1>

            <p className="mt-5 max-w-lg text-base leading-7 text-indigo-100 md:text-lg">
              From exciting concerts to inspiring conferences,
              find your next favourite experience with Eventify.
            </p>

            <button
              onClick={() =>
                document
                  .getElementById("explore-events")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 font-bold text-indigo-700 transition hover:bg-indigo-50"
            >
              Explore Events
              <ArrowRight size={18} />
            </button>

          </div>
        </div>
      </section>

      {/* Events Section */}
      <main
        id="explore-events"
        className="mx-auto max-w-7xl px-5 py-14 md:px-12"
      >

        <div className="mb-8">
          <p className="mb-2 text-sm font-bold uppercase tracking-widest text-indigo-600">
            Find your next experience
          </p>

          <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">
            Explore Events
          </h2>

          <p className="mt-2 text-slate-500">
            Discover experiences happening around you.
          </p>
        </div>

        {/* Search */}
        <form
          onSubmit={handleSearch}
          className="mb-8 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm md:flex-row"
        >
          <div className="flex flex-1 items-center gap-3 rounded-xl bg-slate-50 px-4">
            <Search size={20} className="text-slate-400" />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search events by name..."
              className="w-full bg-transparent py-3 text-slate-800 outline-none placeholder:text-slate-400"
            />
          </div>

          <select
            value={category}
            onChange={(e) => handleCategory(e.target.value || "All")}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-700 outline-none focus:border-indigo-500"
          >
            <option value="">All Categories</option>
            <option value="Technology">Technology</option>
            <option value="Music">Music</option>
            <option value="Sports">Sports</option>
            <option value="Education">Education</option>
            <option value="Entertainment">Entertainment</option>
          </select>

          <button
            type="submit"
            className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-700"
          >
            <Search size={18} />
            Search
          </button>
        </form>

        {/* Category Filters */}
        <div className="mb-5 flex flex-wrap gap-3">
          {categories.map((item) => {
            const Icon = item.icon;
            const active =
              (item.name === "All" && category === "") ||
              category === item.name;

            return (
              <button
                key={item.name}
                onClick={() => handleCategory(item.name)}
                className={`inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "border-indigo-600 bg-indigo-600 text-white shadow-md shadow-indigo-200"
                    : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-600"
                }`}
              >
                <Icon size={16} />
                {item.name}
              </button>
            );
          })}
        </div>

        {/* Subcategory Filters */}
        {currentSubcategories.length > 0 && (
          <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-4">
            <p className="mb-3 text-sm font-bold text-slate-600">
              Explore {category} Subcategories
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setSubcategory("")}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  !subcategory
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600"
                }`}
              >
                All {category}
              </button>

              {currentSubcategories.map((item) => (
                <button
                  key={item}
                  onClick={() => handleSubcategory(item)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                    subcategory === item
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Success / Error Messages */}
        {message && (
          <div className="mb-6 flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-indigo-700">
            <p className="font-medium">{message}</p>

            <button
              onClick={() => setMessage("")}
              aria-label="Dismiss message"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-xl border border-red-100 bg-red-50 p-4 text-red-600">
            {error}
          </div>
        )}

        {/* Event Cards */}
        {loading ? (
          <div className="py-20 text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />

            <p className="mt-4 font-medium text-slate-500">
              Finding amazing events...
            </p>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white py-20 text-center shadow-sm">
            <Ticket size={44} className="mx-auto mb-4 text-indigo-300" />

            <h3 className="text-xl font-bold">No events found</h3>

            <p className="mt-2 text-slate-500">
              Try another search or check back later.
            </p>

            <button
              onClick={clearFilters}
              className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <>
            <div className="mb-5 flex items-center justify-between">
              <p className="font-semibold text-slate-600">
                {filteredEvents.length}{" "}
                {filteredEvents.length === 1 ? "event" : "events"} found
              </p>

              {(search || category || subcategory) && (
                <button
                  onClick={clearFilters}
                  className="text-sm font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  Clear filters
                </button>
              )}
            </div>

            <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">

              {filteredEvents.map((event) => {
                const soldOut = event.availableSeats <= 0;
                const started = new Date(event.dateTime) <= new Date();

                return (
                  <article
                    key={event.id}
                    className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                  >

                    {/* Event Image */}
                    <div className="relative h-52 overflow-hidden bg-slate-100">
                      <img
                        src={getEventImage(event)}
                        alt={`${event.subcategory || event.category} event`}
                       // className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        className="w-full h-[180px] sm:h-[200px] md:h-[220px] lg:h-[240px] object-cover object-center rounded-xl" 
                       loading="lazy"
                      />

                      <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                        <span className="rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-indigo-700 shadow-sm backdrop-blur">
                          {event.category}
                        </span>

                        {event.subcategory && (
                          <span className="rounded-full bg-indigo-600/95 px-3 py-1.5 text-xs font-bold text-white shadow-sm backdrop-blur">
                            {event.subcategory}
                          </span>
                        )}
                      </div>

                      {soldOut && (
                        <span className="absolute right-4 top-4 rounded-full bg-red-600 px-3 py-1.5 text-xs font-bold text-white">
                          SOLD OUT
                        </span>
                      )}
                    </div>

                    {/* Event Details */}
                    <div className="p-5">

                      <h3 className="line-clamp-1 text-xl font-bold text-slate-900">
                        {event.name}
                      </h3>

                      <div className="mt-4 space-y-3 text-sm text-slate-500">

                        <p className="flex items-center gap-2">
                          <MapPin size={17} className="shrink-0 text-indigo-500" />
                          <span className="line-clamp-1">{event.venue}</span>
                        </p>

                        <p className="flex items-center gap-2">
                          <CalendarDays size={17} className="shrink-0 text-indigo-500" />
                          {formatDate(event.dateTime)}
                        </p>

                        <p className="flex items-center gap-2">
                          <Ticket size={17} className="shrink-0 text-indigo-500" />
                          {event.availableSeats} seats available
                        </p>

                      </div>

                      <div className="my-5 border-t border-slate-100" />

                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-medium text-slate-400">
                            Starting from
                          </p>

                          <p className="text-2xl font-extrabold text-slate-900">
                            ₹{event.price}
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                            soldOut || started
                              ? "bg-red-50 text-red-600"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {soldOut
                            ? "Sold Out"
                            : started
                            ? "Event Started"
                            : "Available"}
                        </span>
                      </div>

                      {/* Booking Controls */}
                      <div className="mt-5 flex gap-3">

                        <input
                          type="number"
                          min="1"
                          max={event.availableSeats}
                          value={ticketCounts[event.id] || 1}
                          onChange={(e) =>
                            setTicketCounts((prev) => ({
                              ...prev,
                              [event.id]: e.target.value,
                            }))
                          }
                          disabled={soldOut || started}
                          aria-label={`Ticket quantity for ${event.name}`}
                          className="w-20 rounded-xl border border-slate-200 bg-slate-50 px-2 py-3 text-center font-semibold text-slate-800 outline-none focus:border-indigo-500 disabled:opacity-50"
                        />

                        <button
                          onClick={() => handleBooking(event.id)}
                          disabled={soldOut || started}
                          className="flex-1 rounded-xl bg-indigo-600 py-3 font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                        >
                          Book Tickets
                        </button>

                      </div>
                    </div>
                  </article>
                );
              })}

            </div>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white px-5 py-8 text-center">
        <h3 className="text-xl font-extrabold text-indigo-600">
          Eventify.
        </h3>

        <p className="mt-2 text-sm text-slate-500">
          Discover events. Create memories.
        </p>

        <p className="mt-4 text-xs text-slate-400">
          © 2026 Eventify (Created by Ritik Raushan). All rights reserved.
        </p>
      </footer>

    </div>
  );
};

export default Events;
