
import { useEffect, useState } from "react";
import {
    CalendarDays,
    MapPin,
    Plus,
    Trash2,
    Ticket,
    Image as ImageIcon,
    Users,
    Music,
    Trophy,
    GraduationCap,
    Laptop,
    Sparkles,
} from "lucide-react";
import api from "../services/api";

const initialForm = {
    code: "",
    name: "",
    venue: "",
    category: "Technology",
    subcategory: "",
    imageUrl: "",
    dateTime: "",
    price: "",
    totalSeats: "",
};

const categoryOptions = {
    Technology: [
        "Tech Conference",
        "AI Summit",
        "Coding Competition",
        "Startup Expo",
        "Hackathon",
    ],
    Sports: [
        "Cricket",
        "Basketball",
        "Football",
        "Badminton",
        "Volleyball",
        "Athletics",
        "Tennis",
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
    Business: [
        "Networking Event",
        "Business Conference",
        "Startup Meetup",
    ],
    Other: ["Other"],
};

const categoryIcons = {
    Technology: Laptop,
    Sports: Trophy,
    Music: Music,
    Education: GraduationCap,
    Entertainment: Sparkles,
    Business: Users,
    Other: Ticket,
};

const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

const labelClass = "mb-2 block text-sm font-semibold text-slate-700";
const MIN_DATE_TIME = new Date(
    Date.now() - new Date().getTimezoneOffset() * 60000
).toISOString().slice(0, 16);
const Admin = () => {
    const [events, setEvents] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [editingEventId, setEditingEventId] = useState(null);
    const [seatInputs, setSeatInputs] = useState({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const fetchEvents = async () => {
        setLoading(true);

        try {
            const response = await api.get("/events");
            setEvents(response.data.events || []);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load events.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
          Promise.resolve().then(fetchEvents);
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => {
            if (name === "category") {
                return {
                    ...prev,
                    category: value,
                    subcategory: "",
                };
            }

            return {
                ...prev,
                [name]: value,
            };
        });
    };


    const handleEditEvent = (event) => {
        setEditingEventId(event.id);

        setForm({
            code: event.code || "",
            name: event.name || "",
            venue: event.venue || "",
            category: event.category || "Technology",
            subcategory: event.subcategory || "",
            imageUrl: event.imageUrl || "",
            dateTime: event.dateTime
                ? new Date(
                    new Date(event.dateTime).getTime() -
                    new Date(event.dateTime).getTimezoneOffset() * 60000
                )
                    .toISOString()
                    .slice(0, 16)
                : "",
            price: String(event.price ?? ""),
            totalSeats: String(event.totalSeats ?? ""),
        });

        setMessage("");
        setError("");

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    const handleCancelEdit = () => {
        setEditingEventId(null);
        setForm(initialForm);
        setMessage("");
        setError("");
    };





    const handleCreateEvent = async (e) => {
        e.preventDefault();

        setSaving(true);
        setMessage("");
        setError("");

        try {
            const payload = {
                ...form,
                subcategory: form.subcategory || null,
                imageUrl: form.imageUrl.trim() || null,
                dateTime: new Date(form.dateTime).toISOString(),
                price: Number(form.price),
                totalSeats: Number(form.totalSeats),
            };

            if (editingEventId) {
                await api.put(`/events/${editingEventId}`, payload);
                setMessage("Event updated successfully!");
                setEditingEventId(null);
            } else {
                await api.post("/events", payload);
                setMessage("Event created successfully!");
            }

            setForm(initialForm);
            await fetchEvents();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                (editingEventId
                    ? "Unable to update event."
                    : "Unable to create event.")
            );
        } finally {
            setSaving(false);
        }
    };


    const handleAddSeats = async (eventId) => {
        const seats = Number(seatInputs[eventId]);

        if (!Number.isInteger(seats) || seats < 1) {
            setError("Please enter a valid number of seats.");
            return;
        }

        setError("");
        setMessage("");

        try {
            await api.post(`/events/${eventId}/add-seats`, { seats });

            setMessage("Seats added successfully!");
            setSeatInputs((prev) => ({
                ...prev,
                [eventId]: "",
            }));

            await fetchEvents();
        } catch (err) {
            setError(err.response?.data?.message || "Unable to add seats.");
        }
    };

    const handleDeleteEvent = async (eventId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this event?"
        );

        if (!confirmed) return;

        setError("");
        setMessage("");

        try {
            await api.delete(`/events/${eventId}`);

            setMessage("Event deleted successfully!");
            await fetchEvents();
        } catch (err) {
            setError(err.response?.data?.message || "Unable to delete event.");
        }
    };

    const formatDate = (date) =>
        new Date(date).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
        });


    return (
        <div className="min-h-screen bg-slate-50 px-4 py-8 text-slate-800 sm:px-6 lg:px-10">
            <div className="mx-auto max-w-7xl">

                {/* HEADER */}
                <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                    <div>
                        <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">
                            Eventify Management
                        </p>

                        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                            Admin Dashboard
                        </h1>

                        <p className="mt-2 text-sm text-slate-500">
                            Create events, manage tickets and organize experiences.
                        </p>
                    </div>

                    <div className="flex items-center gap-3 rounded-2xl border border-indigo-100 bg-white px-5 py-4 shadow-sm">
                        <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                            <Ticket size={22} />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-slate-900">
                                {events.length}
                            </p>
                            <p className="text-xs text-slate-500">Total Events</p>
                        </div>
                    </div>
                </div>

                {/* ALERTS */}
                {message && (
                    <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">
                        {message}
                    </div>
                )}

                {error && (
                    <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
                        {error}
                    </div>
                )}

                {/* CREATE EVENT FORM */}
                <section className="mb-12 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-100 px-6 py-6 sm:px-8">
                        <div className="flex items-center gap-3">
                            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                                <Plus size={22} />
                            </div>

                            <div>
                                <h2 className="text-xl font-bold text-slate-900">
                                    {editingEventId ? "Edit Event" : "Create New Event"}
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    {editingEventId
                                        ? "Update event details and save your changes."
                                        : "Add event details and choose its own image."}
                                </p>
                            </div>
                        </div>
                    </div>

                    <form onSubmit={handleCreateEvent} className="p-6 sm:p-8">
                        <div className="grid gap-5 md:grid-cols-2">

                            <div>
                                <label className={labelClass}>Event Code</label>
                                <input
                                    name="code"
                                    value={form.code}
                                    onChange={handleChange}
                                    placeholder="EVT-001"
                                    required
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className={labelClass}>Event Name</label>
                                <input
                                    name="name"
                                    value={form.name}
                                    onChange={handleChange}
                                    placeholder="University Cricket Championship"
                                    required
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className={labelClass}>Venue</label>
                                <input
                                    name="venue"
                                    value={form.venue}
                                    onChange={handleChange}
                                    placeholder="BIT Mesra, Ranchi"
                                    required
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className={labelClass}>Category</label>
                                <select
                                    name="category"
                                    value={form.category}
                                    onChange={handleChange}
                                    className={inputClass}
                                >
                                    {Object.keys(categoryOptions).map((category) => (
                                        <option key={category} value={category}>
                                            {category}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className={labelClass}>Event Subcategory</label>
                                <select
                                    name="subcategory"
                                    value={form.subcategory}
                                    onChange={handleChange}
                                    className={inputClass}
                                >
                                    <option value="">Select event type</option>

                                    {categoryOptions[form.category]?.map((item) => (
                                        <option key={item} value={item}>
                                            {item}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className={labelClass}>Event Date & Time</label>
                                <input
                                    type="datetime-local"
                                    name="dateTime"
                                    value={form.dateTime}
                                    onChange={handleChange}
                                    min={MIN_DATE_TIME}
                                    required
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className={labelClass}>Ticket Price (₹)</label>
                                <input
                                    type="number"
                                    name="price"
                                    value={form.price}
                                    onChange={handleChange}
                                    min="0"
                                    step="0.01"
                                    placeholder="499"
                                    required
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className={labelClass}>Total Seats</label>
                                <input
                                    type="number"
                                    name="totalSeats"
                                    value={form.totalSeats}
                                    onChange={handleChange}
                                    min="1"
                                    step="1"
                                    placeholder="100"
                                    required
                                    className={inputClass}
                                />
                            </div>

                            {/* IMAGE URL */}
                            <div className="md:col-span-2">
                                <label className={labelClass}>
                                    Event Image URL
                                    <span className="ml-2 font-normal text-slate-400">
                                        (Optional)
                                    </span>
                                </label>

                                <div className="relative">
                                    <ImageIcon
                                        size={18}
                                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                                    />

                                    <input
                                        type="url"
                                        name="imageUrl"
                                        value={form.imageUrl}
                                        onChange={handleChange}
                                        placeholder="https://example.com/event-image.jpg"
                                        className={`${inputClass} pl-11`}
                                    />


                                </div>

                                <p className="mt-2 text-xs text-slate-400">
                                    Paste a direct image URL. You can use an image hosted on
                                    Unsplash or another image hosting service.
                                </p>
                            </div>

                            {/* IMAGE PREVIEW */}
                            {form.imageUrl.trim() && (
                                <div className="md:col-span-2">
                                    <p className={labelClass}>Image Preview</p>

                                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                                        <img
                                            src={form.imageUrl}
                                            alt="Event preview"
                                            className="h-56 w-full object-cover"
                                            onError={(e) => {
                                                e.currentTarget.style.display = "none";
                                            }}
                                        />
                                    </div>
                                </div>
                            )}

                            {/* SUBMIT */}
                            <div className="md:col-span-2">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                                >
                                    <Plus size={19} />
                                    {saving
                                        ? editingEventId
                                            ? "Updating Event..."
                                            : "Creating Event..."
                                        : editingEventId
                                            ? "Save Changes"
                                            : "Create Event"}
                                </button>

                                {editingEventId && (
                                    <button
                                        type="button"
                                        onClick={handleCancelEdit}
                                        className="mt-3 w-full rounded-xl border border-slate-200 px-6 py-3.5 font-semibold text-slate-600 transition hover:bg-slate-50 sm:ml-3 sm:mt-0 sm:w-auto"
                                    >
                                        Cancel Edit
                                    </button>
                                )}
                            </div>
                        </div>
                    </form>
                </section>

                {/* MANAGE EVENTS */}
                <section>
                    <div className="mb-6">
                        <h2 className="text-2xl font-bold text-slate-900">
                            Manage Events
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            View event details and manage ticket availability.
                        </p>
                    </div>

                    {loading ? (
                        <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-slate-500">
                            Loading events...
                        </div>
                    ) : events.length === 0 ? (
                        <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center">
                            <Ticket className="mx-auto mb-3 text-slate-300" size={36} />
                            <p className="font-semibold text-slate-700">
                                No events available
                            </p>
                            <p className="mt-1 text-sm text-slate-500">
                                Create your first event using the form above.
                            </p>
                        </div>
                    ) : (
                        <div className="grid gap-6 md:grid-cols-2">

                            {events.map((event) => {
                                const EventIcon = categoryIcons[event.category] || Ticket;

                                return (
                                    <div
                                        key={event.id}
                                        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                                    >
                                        {/* EVENT IMAGE */}
                                        {event.imageUrl ? (
                                            <img
                                                src={event.imageUrl}
                                                alt={event.name}
                                                className="h-48 w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-48 items-center justify-center bg-gradient-to-br from-indigo-100 to-violet-100 text-indigo-500">
                                                <EventIcon size={48} />
                                            </div>
                                        )}

                                        <div className="p-6">
                                            <div className="mb-4 flex items-start justify-between gap-3">
                                                <div>
                                                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                                                        {event.code}
                                                    </span>

                                                    <h3 className="mt-2 text-xl font-bold text-slate-900">
                                                        {event.name}
                                                    </h3>
                                                </div>


                                                <div className="flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleEditEvent(event)}
                                                        className="rounded-lg px-3 py-2 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50"
                                                        title="Edit event"
                                                    >
                                                        Edit
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteEvent(event.id)}
                                                        className="rounded-lg p-2 text-red-500 transition hover:bg-red-50"
                                                        title="Delete event"
                                                    >
                                                        <Trash2 size={19} />
                                                    </button>
                                                </div>

                                            </div>

                                            <div className="space-y-3 text-sm text-slate-500">
                                                <p className="flex items-center gap-2">
                                                    <MapPin size={16} className="shrink-0" />
                                                    {event.venue}
                                                </p>

                                                <p className="flex items-center gap-2">
                                                    <CalendarDays size={16} className="shrink-0" />
                                                    {formatDate(event.dateTime)}
                                                </p>

                                                <p className="flex items-center gap-2">
                                                    <Ticket size={16} className="shrink-0" />
                                                    {event.availableSeats} / {event.totalSeats} seats available
                                                </p>
                                            </div>

                                            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                                                <span className="text-lg font-bold text-slate-900">
                                                    ₹{event.price}
                                                </span>

                                                <div className="flex flex-wrap gap-2">
                                                    <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600">
                                                        {event.category}
                                                    </span>

                                                    {event.subcategory && (
                                                        <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-600">
                                                            {event.subcategory}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* ADD SEATS */}
                                            <div className="mt-5 flex gap-3">
                                                <input
                                                    type="number"
                                                    min="1"
                                                    step="1"
                                                    placeholder="Seats"
                                                    value={seatInputs[event.id] || ""}
                                                    onChange={(e) =>
                                                        setSeatInputs((prev) => ({
                                                            ...prev,
                                                            [event.id]: e.target.value,
                                                        }))
                                                    }
                                                    className="w-28 rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                                />

                                                <button
                                                    type="button"
                                                    onClick={() => handleAddSeats(event.id)}
                                                    className="flex-1 rounded-xl border border-indigo-200 py-2 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50"
                                                >
                                                    Add Seats
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}

                        </div>
                    )}
                </section>
            </div>
        </div>
    );
};

export default Admin;
