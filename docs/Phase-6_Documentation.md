# MedPoint AI – Phase 6 Documentation

**Project:** MedPoint AI – Clinic Management API  
**Phase:** Phase 6 – Email Notifications  
**Status:** ✅ Implemented  
**Branch:** `develop`  
**Production URL:** https://medpoint-ai.onrender.com  

---

## 1. Phase Objectives

| Objective | Status |
|-----------|--------|
| Optional patient email field | ✅ Completed |
| Appointment confirmation email | ✅ Completed |
| Queue “called” notification | ✅ Completed |
| Prescription dispensed notification | ✅ Completed |
| All emails non-blocking (fire-and-forget) | ✅ Completed |
| No API failure on email errors | ✅ Completed |

---

## 2. Email Notification Matrix

| Notification | Trigger | Recipient | Condition |
|--------------|---------|-----------|-----------|
| Password reset | `POST /auth/forgot-password` | Staff user | Always (if account exists) |
| Low-stock alert | Stock ≤ threshold | `LOW_STOCK_EMAIL` or `EMAIL_USER` | Always when triggered |
| Appointment confirmation | Appointment created | Patient | Only if `patient.email` is set |
| Queue called | Queue status → `called` | Patient | Only if `patient.email` is set |
| Prescription dispensed | Prescription status → `dispensed` | Patient | Only if `patient.email` is set |

---

## 3. Patient Model Change

Added **optional** field:

```js
email: {
  type: String,
  trim: true,
  lowercase: true,
  // validated format when provided
}
```

- Phone remains required and unique  
- Email is optional – existing patients without email continue to work  
- Create / update patient endpoints accept `email`

---

## 4. Security & Reliability Rules

- Emails never block the HTTP response
- Email failures are logged only – API still returns success
- No sensitive medical data in email bodies
- Only name, date, time, ticket number, drug names (generic) are included
- Zod validates email format when provided

---

## 5. How to Test

### 5.1 Create / update patient with email

```json
POST /api/v1/patients
{
  "fullName": "Nakato Grace",
  "phone": "0700123456",
  "email": "grace@example.com",
  "gender": "female",
  "dob": "1995-06-15"
}
```

Or:

```json
PATCH /api/v1/patients/:id
{ "email": "grace@example.com" }
```

### 5.2 Appointment confirmation

Book an appointment for a patient who has an email.  
Check the inbox (and server logs if SMTP fails).

### 5.3 Queue called

```json
PATCH /api/v1/queue/:id/status
{ "status": "called" }
```

Patient receives “You have been called” email if email is set.

### 5.4 Prescription dispensed

```json
PATCH /api/v1/prescriptions/:id/status
{ "status": "dispensed" }
```

Patient receives “Prescription ready” email if email is set.

---

## 6. Environment Variables

| Variable | Purpose |
|----------|---------|
| `EMAIL_HOST` | SMTP host |
| `EMAIL_PORT` | SMTP port |
| `EMAIL_USER` | SMTP username |
| `EMAIL_PASS` | SMTP password / app password |
| `EMAIL_FROM` | From address (optional) |
| `LOW_STOCK_EMAIL` | Recipient for low-stock alerts (optional) |
| `CLIENT_URL` | Used in password-reset links |

---

## 7. Files Changed

| File | Change |
|------|--------|
| `src/models/Patient.model.js` | Optional `email` |
| `src/validations/patient.validation.js` | Email validation |
| `src/controllers/patient.controller.js` | Create/update support email |
| `src/controllers/appointment.controller.js` | Pass `patient.email` to confirmation |
| `src/controllers/queue.controller.js` | Send “called” notification |
| `src/controllers/prescription.controller.js` | Send “dispensed” notification |
| `src/services/email.service.js` | New notification functions |
| `docs/PHASE6_DOCUMENTATION.md` | This document |

---

## 8. Notes

- If SMTP is not configured correctly, the API still succeeds; only the email is skipped/logged.
- For production, prefer a transactional provider (Resend, SendGrid, etc.) by swapping the transporter config.
