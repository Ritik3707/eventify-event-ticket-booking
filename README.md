# 🎟️ Eventify — Event Ticket Booking System

![Node.js](https://img.shields.io/badge/Node.js-v20+-339933?style=flat&logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-Vite-61DAFB?style=flat&logo=react&logoColor=black)
![Express](https://img.shields.io/badge/Express.js-Backend-000000?style=flat&logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-SQLite-2D3748?style=flat&logo=prisma&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-Styled-38B2AC?style=flat&logo=tailwind-css&logoColor=white)
![Tests](https://img.shields.io/badge/Tests-39%20Passing-brightgreen?style=flat&logo=jest&logoColor=white)

A full-stack event ticket booking application where users can discover upcoming events, search and filter events, book tickets, and manage their bookings. Administrators can create, update, and delete events and manage available seats.

---

## 📑 Table of Contents
- [Overview](#-overview)
- [Features](#-features)
  - [User Features](#-user-features)
  - [Admin Features](#-admin-features)
  - [Security and Business Logic](#-security-and-business-logic)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Prerequisites](#-prerequisites)
- [Installation and Setup](#-installation-and-setup)
- [Running Tests](#-running-tests)
- [Screenshots](#-screenshots)
- [My AI Usage](#-my-ai-usage)
- [Development Approach](#-development-approach)
- [Future Improvements](#-future-improvements)

---

## 📌 Overview

Eventify is designed around clean architectural separation (`routes → controllers → services → Prisma ORM`) on the backend and a responsive component-driven UI on the frontend. It enforces core ticket-booking integrity rules—such as atomic seat availability checks, past-event booking prevention, duplicate-cancellation guards, and historical ticket price snapshots—backed by an automated Jest and Supertest integration suite.

---

## ✨ Features

### 👤 User Features
* **User Registration & Login:** Create an account and sign in securely.
* **JWT-Based Authentication:** Persistent session authentication with protected endpoints.
* **Browse Upcoming Events:** View active upcoming events with clean card layouts.
* **Search & Filter:** Search events by name and filter by category.
* **Event Details:** Inspect event descriptions, cover images, venue details, dates, available seats, and ticket pricing.
* **Ticket Booking:** Book tickets with real-time quantity and seat availability validation.
* **Personal Booking History:** View all past and active bookings in the **My Bookings** dashboard.
* **Booking Cancellation:** Cancel eligible upcoming bookings.
* **Automatic Seat Restoration:** Cancelled ticket quantities are automatically returned to the event's available seat pool.

### 🛠️ Admin Features
* **Create New Events:** Publish new events with full metadata and seat counts.
* **Update Existing Events:** Edit event details, schedules, venues, and pricing.
* **Delete Events:** Remove events from the catalog.
* **Seat Inventory Management:** Add additional seats to existing events.
* **Catalog Metadata:** Manage event categories, subcategories, and image URLs.

### 🔒 Security and Business Logic
* **Password Hashing:** User passwords are salted and hashed with `bcryptjs` prior to storage.
* **Protected API Routes:** Middleware verifies JWT tokens before granting access to booking or admin endpoints.
* **Role-Based Admin Authorization:** Event creation, updates, deletions, and seat additions are restricted strictly to admin accounts.
* **Booking Ownership Validation:** Users can only view or cancel bookings that belong to their authenticated account.
* **Past Event Protection:** Prevents users from booking tickets for events whose date has already passed.
* **Overbooking Prevention:** Validates requested ticket quantities against remaining seats to prevent bookings exceeding available capacity.
* **Duplicate Cancellation Prevention:** Guards against cancelling an already-cancelled booking and prevents double-restoring seats.
* **Ticket Price Snapshot:** Stores the ticket price at the exact time of booking so subsequent event price updates do not alter existing booking records.

---

## 🧰 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React.js, Vite, Tailwind CSS, Axios, React Router DOM, Lucide React |
| **Backend** | Node.js, Express.js, Prisma ORM, SQLite, JWT Authentication, bcryptjs |
| **Testing & Development** | Jest, Supertest, Nodemon, Git and GitHub |

---

## 📂 Project Structure

```text
incubyte-event-ticket-booking/
├── backend/
│   ├── prisma/               # Prisma schema & SQLite migrations
│   ├── src/
│   │   ├── config/           # Environment & database configuration
│   │   ├── controllers/      # Request/response handlers
│   │   ├── middleware/       # Auth, admin guard & error handling middleware
│   │   ├── routes/           # Express API route definitions
│   │   ├── services/         # Core business logic & database operations
│   │   └── app.js            # Express application entry point
│   ├── tests/                # Jest & Supertest integration test suites
│   └── package.json
├── frontend/
│   ├── public/               # Static public assets
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── context/          # Global React context (auth state)
│   │   ├── pages/            # Application pages (Home, Login, Register, My Bookings, Admin)
│   │   └── services/         # Axios API integration layer
│   └── package.json
├── prompts/                  # AI prompts used during development & review
├── screenshots/              # Application UI screenshots
└── README.md
