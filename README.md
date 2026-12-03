# EventHive

EventHive is a backend for booking event tickets. Organizers create events. Attendees browse them and book tickets. The app keeps track of how many seats are left, so an event can never be oversold.

I built this for Assignment 2. It is a REST API only (no frontend).

## Links

| What | Link |
| :--- | :--- |
| GitHub repo | `https://github.com/yourusername/eventhive-api` *(add yours)* |
| Live API | `https://your-app.onrender.com` *(add yours)* |
| Interview video | `https://drive.google.com/...` *(add yours)* |

## What I used

- **Node.js** (22 or 24) with **TypeScript** in strict mode
- **Express 5**
- **PostgreSQL** with the plain `pg` driver (no ORM, only parameterized SQL like `$1, $2`)
- **bcryptjs** to hash passwords (10 salt rounds)
- **jsonwebtoken** for login tokens
- **dotenv** for environment variables
- **tsx** to run TypeScript while developing

## How the code is organized

Each feature has its own folder. Inside, the flow is always `route → controller → service`. The route says which URL and who can use it. The controller reads the request and sends the response. The service talks to the database and holds the business rules.

```text
src/
├── server.ts                 # starts the server after the tables are ready
├── app.ts                    # express setup, routes, error handlers
└── app/
    ├── config/               # reads the .env file in one place
    ├── db/                   # pg Pool, table creation, transaction helper
    ├── errors/ApiError.ts    # custom error with a status code
    ├── helpers/jwtHelpers.ts # create and verify tokens
    ├── interfaces/           # adds req.user to the Express Request type
    ├── middlewares/          # auth (role check), globalErrorHandler, notFound
    ├── shared/sendResponse.ts# the success response format
    └── modules/
        ├── auth/             # signup, login
        ├── event/            # create, list, get one, update, delete
        └── booking/          # book, my bookings, cancel
```

Express 5 passes errors from `async` functions to the error handler by itself, so I did not need any try/catch or wrapper in the controllers. Services just `throw new ApiError(status, message)`.

## Roles

| Role | Can do |
| :--- | :--- |
| **attendee** | Sign up, log in, browse events, book tickets, see own bookings, cancel own bookings |
| **organizer** | Everything an attendee can, **except** booking their own event (gets `403`). Can also create, update and delete their own events |

## Run it on your computer

You need Node.js 22 or 24 and a PostgreSQL database (local, or a free one from Neon / Supabase / Aiven).

**1. Install packages**

```bash
pnpm install
```

**2. Create a `.env` file in the project root**

```env
PORT=5000
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/eventhive
JWT_SECRET=put_a_long_random_secret_here
JWT_EXPIRES_IN=7d
```

| Variable | Meaning |
| :--- | :--- |
| `PORT` | Port the server listens on |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used to sign tokens. Keep it private |
| `JWT_EXPIRES_IN` | How long a token stays valid, e.g. `7d` |

**3. Start the server**

```bash
pnpm server
```

When it works you will see:

```text
Database connected
Server is running on port: 5000
```

The three tables (`users`, `events`, `bookings`) are created automatically the first time the server starts. If the database cannot be reached, the server stops with an error instead of running half broken.

## Database

**users**: `id`, `name`, `email` (unique), `password` (hashed, never returned), `role` (`attendee` or `organizer`, default `attendee`), `created_at`, `updated_at`

**events**: `id`, `title`, `description`, `category`, `date`, `location`, `total_seats` (> 0), `available_seats` (never below 0, never above `total_seats`), `price` (0 or more, 2 decimals), `organizer_id` → `users.id`, `created_at`, `updated_at`

**bookings**: `id`, `event_id` → `events.id` (cascade delete), `attendee_id` → `users.id`, `tickets_booked` (> 0), `total_price`, `status` (`confirmed` or `cancelled`, default `confirmed`), `created_at`, `updated_at`

The rules are also enforced in the database itself with `CHECK`, `UNIQUE`, `NOT NULL` and foreign keys, not only in the code.

## Authentication

Log in to get a token. Send it on protected routes in the `Authorization` header. Both of these work:

```text
Authorization: Bearer <token>
Authorization: <token>
```

The token holds `{ "id": <user id>, "role": "<role>" }`.

- Missing, wrong or expired token → `401`
- Valid token but the wrong role → `403`
- For routes with `:id`, the app checks that the thing exists first (`404`), then checks that you own it (`403`)

## Response format

Success:

```json
{
  "success": true,
  "message": "What happened",
  "data": {}
}
```

Error:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

`errors` only appears for validation problems. Other errors (like "sold out") send just a `message`. Stack traces and raw SQL errors are never sent to the client.

| Code | When |
| :--- | :--- |
| `200` | Successful GET, PATCH, DELETE |
| `201` | Something was created |
| `400` | Bad input, not enough seats, event already passed, seats lower than tickets sold, event has confirmed bookings |
| `401` | Missing or invalid token |
| `403` | Wrong role, or not your resource |
| `404` | Not found |
| `409` | Email already used, or booking already cancelled |
| `500` | Unexpected server error |

---

## API Endpoints

Base path: `/api/v1`

### 1. Sign up

`POST /api/v1/auth/signup` · Public

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

`role` is optional (default `attendee`). Password must be at least 6 characters.

**201:**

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

Errors: `400` bad input · `409` email already registered

### 2. Log in

`POST /api/v1/auth/login` · Public

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**200:**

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

Errors: `400` bad input · `401` wrong email or password (same message for both, so nobody can guess which emails exist)

### 3. Create event

`POST /api/v1/events` · Organizer only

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

The organizer is taken from the token, not from the body. `available_seats` starts equal to `total_seats`.

**201:** returns the event with `id`, `available_seats: 50`, `price: "1500.00"`, `organizer_id`, `created_at`, `updated_at`.

Errors: `400` bad input · `401` · `403` not an organizer

### 4. Get all events

`GET /api/v1/events` or `GET /api/v1/events?search=TypeScript` · Public

`search` is optional. It is a case-insensitive match on `title` or `description`. Results are newest first. If nothing matches you get `200` with `"data": []`.

### 5. Get one event

`GET /api/v1/events/:id` · Public

Returns the event plus an `organizer` object:

```json
"organizer": { "id": 1, "name": "Sarah Connor", "email": "sarah@eventhive.com" }
```

Errors: `400` invalid id · `404` event not found

### 6. Update event

`PATCH /api/v1/events/:id` · Organizer who owns the event

Send only the fields you want to change: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`. At least one is required.

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

Seat rule: when `total_seats` changes, the app counts the confirmed tickets already sold and sets `available_seats = new total_seats − sold`. If that would go below 0, you get `400`. Example: 50 seats, 10 sold, change to 60 → 50 available.

Changing `price` only affects future bookings. Old bookings keep their price.

Errors: `400` bad input / empty body / seats lower than tickets sold · `401` · `403` not the owner · `404`

### 7. Delete event

`DELETE /api/v1/events/:id` · Organizer who owns the event

If the event has any `confirmed` booking, it cannot be deleted (`400`). Cancelled bookings are removed together with the event.

**200:**

```json
{ "success": true, "message": "Event deleted successfully", "data": null }
```

Errors: `400` has confirmed bookings · `401` · `403` · `404`

### 8. Book tickets

`POST /api/v1/bookings` · Any logged-in user

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

What the app checks, in order:

1. Event exists, else `404`
2. You are not the organizer of that event, else `403`
3. The event date has not passed, else `400`
4. Enough seats are left, else `400`
5. `total_price = price × tickets_booked`
6. Seats go down and the booking is saved as `confirmed`, together in one transaction

**201:**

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

Errors: `400` bad input / not enough seats / event passed · `401` · `403` · `404`

### 9. My bookings

`GET /api/v1/bookings` · Any logged-in user

Returns only your own bookings, newest first, each with a small `event` object (`id`, `title`, `date`, `location`). If you have none you get `200` with `"data": []`.

### 10. Cancel booking

`PATCH /api/v1/bookings/:id/cancel` · The user who owns the booking

1. Booking not found → `404`. Not yours → `403`
2. Already cancelled → `409`
3. Event already started → `400`
4. Otherwise the status becomes `cancelled` and the tickets go back to the event's `available_seats`

Errors: `400` invalid id / event started · `401` · `403` · `404` · `409`

---

## Things I did to keep the seat count safe

- Booking, cancelling, updating and deleting run inside a database transaction.
- The event row is locked while these run, so two people can't grab the last seat at the same time. I tested 20 bookings at once on an event with 5 seats: exactly 5 went through.
- Every query uses parameters (`$1, $2`). User input is never put into the SQL text.
- Passwords are hashed and never sent back in a response.

## Interview video

*(add your link here)*
