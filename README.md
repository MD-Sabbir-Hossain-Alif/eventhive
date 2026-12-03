# EventHive

**Event & Ticket Booking Platform** — a modular REST backend for managing community events, ticket reservations with seat-count inventory, and role-based event organization.

| | |
| :--- | :--- |
| **Live API** | https://eventhive-delta.vercel.app |
| **GitHub** | https://github.com/MD-Sabbir-Hossain-Alif/eventhive |
| **Interview Video** | https://www.youtube.com/watch?v=YuwqJdhQyeg |

---

## ✨ Features

- JWT authentication with two roles: `attendee` and `organizer`
- Organizers create, update and delete **their own** events
- Everyone can browse events and search them by title or description
- Attendees (and organizers, for other people's events) book tickets with automatic seat validation and price calculation
- Booking and cancelling are transactional and row-locked, so seats are never oversold
- Updating `total_seats` recalculates `available_seats` from the tickets already sold
- Consistent JSON response format and centralized error handling

## 🛠️ Tech Stack

| Technology | Usage |
| :--- | :--- |
| Node.js (22.x / 24.x LTS) | Runtime |
| TypeScript (`strict: true`) | Language |
| Express 5.x | Web framework |
| PostgreSQL + `pg` (`Pool`) | Database, raw parameterized SQL, **no ORM** |
| `bcryptjs` | Password hashing (10 salt rounds) |
| `jsonwebtoken` | JWT generation and verification (HS256) |

## 📂 Project Structure

```text
src/
├── app.ts                      # express app, routes, 404 + error
├── server.ts                   # DB init + server start
├── config/index.ts             # environment variables (fail-fast)
├── db/index.ts                 # pg Pool + table creation
├── errors/index.ts             # apiError class
├── middleware/
│   ├── auth.ts                 # JWT verification + role check
│   ├── globalErrorHandler.ts   # centralized error handler
│   ├── notFound.ts             # unknown routes -> 404
│   └── index.d.ts              # req.user typing
├── utils/sendResponse.ts       # one place for the response shape
└── modules/
    ├── auth/                   # route -> controller -> service
    ├── events/
    └── bookings/
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 22.x or 24.x
- [pnpm](https://pnpm.io/)
- A PostgreSQL database (local, or hosted on Neon / Supabase / Aiven)

### Installation

```bash
git clone https://github.com/MD-Sabbir-Hossain-Alif/eventhive.git
cd eventhive
pnpm install
cp .env.example .env     # then edit the values
```

### Environment variables

| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | Port the server listens on | `5000` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:password@host:5432/eventhive?sslmode=require` |
| `JWT_SECRET` | Secret used to sign tokens (use a long random string) | `change-me-to-a-long-random-string` |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |

`.env.example`:

```env
PORT=5000
DATABASE_URL=postgresql://user:password@localhost:5432/eventhive
JWT_SECRET=change-me-to-a-long-random-string
JWT_EXPIRES_IN=7d
```

The app **refuses to start** if any variable is missing, or if the database cannot be reached.

### Run

```bash
pnpm server    # development, auto-reload (tsx watch)
pnpm start     # production
```

The `users`, `events` and `bookings` tables are created automatically on startup (`CREATE TABLE IF NOT EXISTS`).

### Deployment (Render + Neon)

1. Create a PostgreSQL database on Neon and copy its connection string into `DATABASE_URL`.
2. Create a Web Service on Render from this repository.
3. Build command: `pnpm install` · Start command: `pnpm start`
4. Add the four environment variables above in the Render dashboard.

---

## 📡 API Documentation

**Base URL:** `/api/v1`

### Authentication header

Protected endpoints read the token from the `Authorization` header. Both forms are accepted:

```text
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```

The JWT payload is `{ "id": <user id>, "role": "<role>" }`.

### Response format

**Success**

```json
{ "success": true, "message": "Operation description", "data": {} }
```

**Error**

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

`errors` appears only for validation failures. Unexpected failures return `500` with a generic message; stack traces and SQL errors are never sent to the client.

### Endpoint summary

| # | Method | Path | Access |
| :-: | :--- | :--- | :--- |
| 1 | POST | `/api/v1/auth/signup` | Public |
| 2 | POST | `/api/v1/auth/login` | Public |
| 3 | POST | `/api/v1/events` | Organizer |
| 4 | GET | `/api/v1/events` (optional `?search=`) | Public |
| 5 | GET | `/api/v1/events/:id` | Public |
| 6 | PATCH | `/api/v1/events/:id` | Organizer who owns the event |
| 7 | DELETE | `/api/v1/events/:id` | Organizer who owns the event |
| 8 | POST | `/api/v1/bookings` | Any authenticated user |
| 9 | GET | `/api/v1/bookings` | Any authenticated user |
| 10 | PATCH | `/api/v1/bookings/:id/cancel` | Authenticated owner of the booking |

---

### 1. User Registration

`POST /api/v1/auth/signup` — Public

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

- `role` is optional and defaults to `attendee`. Only `attendee` and `organizer` are accepted.
- `password` must be at least 6 characters.

**201 Created**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

**Errors:** `400` validation failure · `409` email already registered

### 2. User Login

`POST /api/v1/auth/login` — Public

```json
{ "email": "sarah@eventhive.com", "password": "securePassword123" }
```

**200 OK**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": { "id": 1, "name": "Sarah Connor", "email": "sarah@eventhive.com", "role": "organizer" }
  }
}
```

**Errors:** `400` validation failure · `401` invalid email or password (same message for both)

### 3. Create Event

`POST /api/v1/events` — Organizer only

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

`organizer_id` is taken from the token, never from the body. `available_seats` starts equal to `total_seats`.

**201 Created**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors:** `400` validation failure · `401` missing/invalid token · `403` caller is not an organizer

### 4. Get All Events (with optional search)

`GET /api/v1/events` or `GET /api/v1/events?search=TypeScript` — Public

- `search` is a case-insensitive partial match on `title` or `description`.
- Results are ordered by `created_at` descending (newest first).
- No matches returns `200` with `"data": []`.

**200 OK** — `data` is an array of event objects (same fields as endpoint 3).

### 5. Get Single Event

`GET /api/v1/events/:id` — Public

**200 OK** — the event object plus an `organizer` object:

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "...": "...",
    "organizer_id": 1,
    "organizer": { "id": 1, "name": "Sarah Connor", "email": "sarah@eventhive.com" },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors:** `400` invalid id · `404` event not found

### 6. Update Event

`PATCH /api/v1/events/:id` — Organizer who owns the event

Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` (at least one required). Only the fields you send are changed.

```json
{ "title": "TypeScript Masterclass", "total_seats": 60 }
```

**Seat adjustment:** when `total_seats` is sent, `available_seats = new_total_seats - confirmed tickets sold`. If that would be negative, the request is rejected with `400`. Changing `price` only affects future bookings.

**200 OK** — the updated event object, message `Event updated successfully`.

**Errors:** `400` validation failure / empty body / `total_seats` below tickets sold · `401` · `403` not the owner · `404` event not found

### 7. Delete Event

`DELETE /api/v1/events/:id` — Organizer who owns the event

An event with any `confirmed` booking cannot be deleted. Remaining `cancelled` bookings are removed with it (cascade delete).

**200 OK**

```json
{ "success": true, "message": "Event deleted successfully", "data": null }
```

**Errors:** `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

### 8. Book Event Tickets

`POST /api/v1/bookings` — Any authenticated user

```json
{ "event_id": 1, "tickets_booked": 2 }
```

Rules, in order: event must exist (`404`) → organizers cannot book their own event (`403`) → event date must not have passed (`400`) → enough `available_seats` (`400`). `total_price = event.price * tickets_booked`.

**201 Created**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

**Errors:** `400` validation failure / insufficient seats / event already passed · `401` · `403` organizer booking own event · `404` event not found

### 9. Get My Bookings

`GET /api/v1/bookings` — Any authenticated user (returns only your own bookings, newest first)

**200 OK**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

**Errors:** `401` missing/invalid token

### 10. Cancel Booking

`PATCH /api/v1/bookings/:id/cancel` — Authenticated owner of the booking

Rules, in order: booking must exist (`404`) → must belong to you (`403`) → must not already be cancelled (`409`) → event must not have started (`400`). On success the status becomes `cancelled` and `tickets_booked` is added back to the event's `available_seats`.

**200 OK** — the booking object with `"status": "cancelled"`, message `Booking cancelled successfully`.

**Errors:** `400` invalid id / event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled

---

## ✅ Validation Rules

| Field | Rule |
| :--- | :--- |
| `name` | non-empty string |
| `email` | valid email format, unique |
| `password` | string, at least 6 characters |
| `role` | optional, `attendee` or `organizer` |
| `title`, `description`, `category`, `location` | non-empty strings |
| `date` | valid ISO date (e.g. `2026-12-10T10:00:00.000Z`) |
| `total_seats` | whole number greater than 0 |
| `price` | number 0 or more, at most 2 decimal places |
| `event_id`, `tickets_booked` | whole numbers, at least 1 |
| `:id` path parameters | positive integers |

## 🚨 Status Codes

| Code | Meaning |
| :-: | :--- |
| `200` | Successful `GET`, `PATCH`, `DELETE` |
| `201` | Resource created (`POST`) |
| `400` | Validation failure, insufficient seats, event already passed, deletion blocked, seats below tickets sold |
| `401` | Missing, malformed, invalid or expired token |
| `403` | Wrong role, organizer booking own event, or resource owned by someone else |
| `404` | Event, booking or route not found |
| `409` | Duplicate email, or booking already cancelled |
| `500` | Unexpected server or database failure |

## 🔒 Security & Integrity Notes

- Every SQL query is parameterized (`$1, $2, ...`); column names in the dynamic `UPDATE` come from a fixed allowlist, never from user input.
- Passwords are hashed with bcrypt and never returned.
- Database `CHECK`, `UNIQUE`, `NOT NULL` and foreign-key constraints back up the application checks.
- Booking, cancelling, updating and deleting run in transactions with `SELECT ... FOR UPDATE` row locks.

## 🎤 Technical Interview Video

[Technical Interview Video Link](https://www.youtube.com/watch?v=YuwqJdhQyeg) — answers to questions 1. JWT Authentication Flow and 2. Role-Based Authorization.

## 👤 Author

**Sabbir** — [GitHub](https://github.com/MD-Sabbir-Hossain-Alif)