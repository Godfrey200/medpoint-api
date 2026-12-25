# MedPoint AI – Clinic Management API

Secure, production-ready REST API for small clinics in Kampala, Uganda.  
**Capstone Project – TechCrush Backend**

**Live API:** [https://medpoint-ai.onrender.com](https://medpoint-ai.onrender.com)  
**Swagger Docs:** [https://medpoint-ai.onrender.com/api-docs](https://medpoint-ai.onrender.com/api-docs)

---

## Stack

| Technology | Purpose |
|------------|---------|
| Node.js 20+ | Runtime |
| Express.js | Web framework |
| MongoDB + Mongoose | Database |
| JWT | Access + Refresh tokens |
| Zod | Request validation |
| GROQ AI | Symptom triage |
| Nodemailer | Email notifications |
| Winston | Structured logging |
| Swagger / OpenAPI | API documentation |
| Helmet, CORS, rate-limit, mongo-sanitize, hpp | Security |

---

## Current Status

| Phase | Focus | Status |
|-------|-------|--------|
| **Phase 1** | Foundation + Auth + Swagger + Deploy | ✅ Completed |
| **Phase 2** | Patients + GROQ AI Triage + Logging/Audit | ✅ Completed |
| **Phase 3** | Appointments (booking, double-booking prevention) | ✅ Completed |
| **Phase 4** | Drug Inventory + Prescriptions (transactions) | ✅ Completed |
| **Phase 5** | Queue Management | ✅ Completed |
| **Phase 6** | Email Notifications | ✅ Completed |

---

## Features Overview

### Phase 1 – Authentication & Security
- Register / Login / Forgot & Reset Password / Refresh Token / Me
- bcrypt (12 rounds), JWT access (15m) + refresh (7d) with rotation
- Role-based access control: `admin`, `doctor`, `nurse`, `pharmacist`
- Helmet, CORS allowlist, rate limiting, NoSQL injection protection
- Centralized error handling + Zod validation
- Swagger UI at `/api-docs`

### Phase 2 – Patients + AI Triage
- Full Patient CRUD with search & pagination
- Soft delete, `createdBy` tracking
- GROQ AI symptom triage (anonymized: only symptoms, age, gender)
- Safe fallback to `MEDIUM` urgency if GROQ fails
- Winston logger + AuditLog for accountability

### Phase 3 – Appointments
- Book / List / Get / Update / Cancel appointments
- Unique compound index prevents double-booking (doctor + date + timeSlot)
- Optional attachment of triage result
- Doctors can only manage their own appointments
- Appointment confirmation email ready

### Phase 4 – Drugs + Prescriptions
- Drug inventory (CRUD, search, category & low-stock filters)
- Dedicated stock adjustment endpoint
- Low-stock email alerts
- Prescription creation with **MongoDB transaction** (atomic stock reduction)
- Dispense / Cancel prescription with proper RBAC
- Insufficient stock is safely rejected

### Phase 5 – Queue Management
- Patient check-in with daily ticket numbers
- Priority from triage urgency (HIGH → MEDIUM → LOW)
- Status flow: waiting → called → in-progress → completed (or skipped/cancelled)
- “Next patient” helper for doctors/nurses
- Prevents duplicate active queue entries

### Phase 6 – Email Notifications
- Optional patient email (phone remains required)
- Appointment confirmation email
- Queue “you have been called” notification
- Prescription dispensed notification
- All emails fire-and-forget (never block the API)

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Environment
cp .env.example .env
# Fill in: MONGODB_URI, JWT secrets, GROQ_API_KEY, EMAIL_*, etc.

# 3. Run
npm run dev
```

| Resource | URL |
|----------|-----|
| Health | http://localhost:5000/health |
| Swagger UI | http://localhost:5000/api-docs |
| OpenAPI JSON | http://localhost:5000/api-docs.json |

---

## API Endpoints Summary

### Auth (`/api/v1/auth`)
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/register` | Public |
| POST | `/login` | Public |
| POST | `/forgot-password` | Public |
| POST | `/reset-password` | Public |
| POST | `/refresh` | Public |
| GET | `/me` | Protected |

### Patients (`/api/v1/patients`)
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/` | Admin, Nurse |
| GET | `/` | Admin, Nurse, Doctor |
| GET | `/:id` | Admin, Nurse, Doctor |
| PATCH | `/:id` | Admin, Nurse |
| DELETE | `/:id` | Admin |

### Triage (`/api/v1/triage`)
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/` | Admin, Nurse, Doctor |

### Appointments (`/api/v1/appointments`)
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/` | Admin, Nurse, Doctor |
| GET | `/` | Admin, Nurse, Doctor |
| GET | `/:id` | Admin, Nurse, Doctor |
| PATCH | `/:id` | Admin, Nurse, Doctor |
| PATCH | `/:id/cancel` | Admin, Nurse, Doctor |

### Drugs (`/api/v1/drugs`)
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/` | Admin, Pharmacist |
| GET | `/` | Admin, Pharmacist, Doctor, Nurse |
| GET | `/:id` | Admin, Pharmacist, Doctor, Nurse |
| PATCH | `/:id` | Admin, Pharmacist |
| DELETE | `/:id` | Admin, Pharmacist |
| PATCH | `/:id/stock` | Admin, Pharmacist |

### Prescriptions (`/api/v1/prescriptions`)
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/` | Admin, Doctor |
| GET | `/` | Admin, Doctor, Pharmacist, Nurse |
| GET | `/:id` | Admin, Doctor, Pharmacist, Nurse |
| PATCH | `/:id/status` | Admin, Doctor, Pharmacist |

### Queue (`/api/v1/queue`)
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/` | Admin, Nurse |
| GET | `/` | Admin, Nurse, Doctor |
| GET | `/next` | Admin, Nurse, Doctor |
| GET | `/:id` | Admin, Nurse, Doctor |
| PATCH | `/:id/status` | Admin, Nurse, Doctor |

---

## Folder Structure

```
src/
├── config/           # env (Zod), db, cloudinary, swagger
├── controllers/      # auth, patient, triage, appointment, drug, prescription, queue
├── routes/           # matching route files
├── models/           # User, Patient, Appointment, Drug, Prescription, Queue, AuditLog
├── services/         # email, groq, audit
├── middlewares/      # auth, role, validate, error
├── validations/      # Zod schemas
├── utils/            # ApiError, ApiResponse, asyncHandler, jwt, logger
├── app.js
└── server.js
```

---

## Security Highlights

- Passwords hashed with **bcrypt 12 rounds**
- JWT Access (15 min) + Refresh (7 days) with rotation
- Password reset tokens hashed (SHA-256), expire in 10 minutes
- Zod validation with `.strict()` on every input
- Helmet, CORS allowlist, `express-mongo-sanitize`, HPP
- Global + stricter auth rate limiting
- MongoDB transactions for stock changes
- Soft deletes only
- Central error handler (no stack traces in production)
- Audit trail for critical actions

---

## Documentation

| Document | Description |
|----------|-------------|
| [PHASE1_DOCUMENTATION.md](./docs/Phase-1_Documentation.md) | Foundation + Auth + Deploy |
| [PHASE2_DOCUMENTATION.md](./docs/Phase-2_Documentation.md) | Patients + AI Triage |
| [PHASE3_DOCUMENTATION.md](./docs/Phase-3_Documentation.md) | Appointments |
| [PHASE4_DOCUMENTATION.md](./docs/Phase-4_Documentation.md) | Drugs + Prescriptions |
| [PHASE5_DOCUMENTATION.md](./docs/Phase-5_Documentation.md) | Queue Management |
| [PHASE6_DOCUMENTATION.md](./docs/Phase-6_Documentation.md) | Email Notifications |
| [DEPLOY.md](./DEPLOY.md) | Render deployment guide |

---

## Deployment

Deployed on **Render** (free tier).  
See [DEPLOY.md](./DEPLOY.md) for environment variables and deployment steps.

**Important:** MongoDB Atlas Network Access must allow `0.0.0.0/0` (or Render IPs) for the free tier.

---

## Roadmap

| Phase | Focus | Status |
|-------|-------|--------|
| 1 | Foundation + Auth + Swagger + Deploy | ✅ Done |
| 2 | Patients + GROQ Triage + Logging | ✅ Done |
| 3 | Appointments | ✅ Done |
| 4 | Drugs + Prescriptions (transactions) | ✅ Done |
| 5 | Queue Management | ✅ Done |
| 6 | Email Notifications | ✅ Done |

---

## License

ISC
