# MediSlot — Clinic Appointment Booking System

**ITUE301: Advanced Web Development Frameworks (Set B)**  
Full-stack clinic appointment booking platform built with **React (Vite)**, **Express.js**, and **MongoDB (Mongoose)**.

---

## Project Structure

```text
├── .env.example
├── README.md
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   ├── events/appointmentEvents.js
│   ├── listeners/reminderListener.js
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/cache.js
│   ├── seed.js
│   └── server.js
└── frontend/
    ├── src/
    │   ├── api/client.js
    │   ├── components/
    │   ├── context/AuthContext.jsx
    │   └── pages/
    ├── index.html
    └── vite.config.js
```

---

## MongoDB Setup Steps

1. Ensure MongoDB Server is running locally on `mongodb://127.0.0.1:27017` (or configure an Atlas URI).
2. Copy `backend/.env.example` to `backend/.env` and update values:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=your_strong_secret_here
   ```
3. Seed initial doctors (4 doctors, including 1 with `isAvailable: false`) and demo accounts:
   ```bash
   cd backend
   npm install
   npm run seed
   ```
   Seeded demo credentials:
   - **Patient:** `patient@medislot.com` / `Password123`
   - **Doctor:** `doctor@medislot.com` / `Password123`

   *(Note: `POST /api/v1/auth/register` always assigns `role: "patient"` and ignores any client-supplied role. Doctor accounts are provisioned directly in MongoDB via `seed.js` or Compass.)*

---

## Run Instructions

### Backend (starts with `node server.js` or `npm start`)
```bash
cd backend
npm install
npm start
# or: node server.js
```
Backend runs at `http://localhost:5000`.

### Frontend (React + Vite)
1. Copy `frontend/.env.example` to `frontend/.env`:
   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   ```
2. Start the development server or build for production:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Frontend runs at `http://localhost:5173`.

---

## Task 2: Lazy Loading Bundle-Size Measurement

Measured using `npm run build` (`vite build`) before and after converting `DoctorPanel` to `React.lazy(() => import('./pages/DoctorPanel'))` wrapped in `<Suspense fallback="Loading doctor tools…">`:

| Build Configuration | Main JS Bundle | Gzip Size | Separate `DoctorPanel` Chunk |
| --- | --- | --- | --- |
| **Before Lazy Loading** (`index-DY8xu722.js`) | 241.16 kB | 80.39 kB | None (bundled in main JS) |
| **After Lazy Loading** (`index-CtAbhGKi.js`) | 238.97 kB | 80.16 kB | `DoctorPanel-DJjjrZGL.js` (3.51 kB / 1.38 kB gzip) |

Lazy loading extracts `DoctorPanel` into an on-demand chunk (`DoctorPanel-DJjjrZGL.js`), reducing the initial main JS bundle downloaded by patients on `/` or `/my-appointments` and loading doctor tools only when `/doctor` is visited.

---

## Task 3: Richardson Maturity Model Level

The MediSlot API reaches **Level 2** of the Richardson Maturity Model because it organizes endpoints around distinct resource URIs (`/api/v1/auth`, `/api/v1/doctors`, `/api/v1/appointments`) and uses proper HTTP verbs (`GET`, `POST`, `PATCH`) together with standard HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because responses return structured JSON payloads without hypermedia controls (HATEOAS links).

---

## Task 5: Caching & Event-Driven Processing Evidence

### (b) `GET /api/v1/doctors` Response-Time Measurements (`node-cache`, 60s TTL)

Measured from server-side `requestLogger` timings across 3 cache `MISS` requests (after invalidation via `PATCH /api/v1/doctors/:id`) and 3 consecutive cache `HIT` requests:

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| Run 1 | 2.01 ms | 0.49 ms |
| Run 2 | 1.57 ms | 0.36 ms |
| Run 3 | 2.74 ms | 0.34 ms |
| **Average** | **2.11 ms** | **0.40 ms** |

**Interpretation:** Serving `GET /api/v1/doctors` from in-memory `node-cache` eliminates the MongoDB query and network/deserialization round-trip, making cache `HIT` responses ~5.3× faster than cache `MISS` responses.

### (c) Non-Blocking EventEmitter Console Log

```text
[REMINDER] start | 2026-12-08T08:15:05.122Z | Sending SMS reminder for MS705103632 (Dr. Ananya Mehta, 10:00)
[POST] /api/v1/appointments 201 32.08 ms (2026-12-08T08:15:05.122Z)
...
[REMINDER] done  | 2026-12-08T08:15:07.137Z | SMS reminder sent for MS705103632
```

The `201` response completes in `32.08 ms` before the 2-second asynchronous SMS reminder finishes (`[REMINDER] done` 2 seconds later).

### (d) Scaling Analysis (3 Backend Instances Behind a Load Balancer)

Running 3 Express instances behind a load balancer breaks stateful, in-process assumptions of stateless service design. First, `node-cache` lives in each instance's private RAM, so invalidating `'doctors:all'` on Instance 1 leaves stale data on Instances 2 and 3; replace it with a shared **Redis** cache. Second, an in-process `EventEmitter` can lose pending reminder jobs if an instance restarts or cannot coordinate workers across nodes; replace it with an external message queue/broker (**BullMQ/Redis** or **RabbitMQ**). Third, the application-level `findOne` slot-clash check suffers from a race condition (TOCTOU) when two patients book the same slot simultaneously on different instances; enforce atomicity at the database layer using a **MongoDB partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` with `partialFilterExpression: { status: { $ne: 'cancelled' } }` (or a MongoDB transaction/distributed lock) so every API instance remains completely stateless.
