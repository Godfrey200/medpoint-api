# MedPoint AI – Phase 3 Documentation

**Project:** MedPoint AI – Clinic Management API  
**Phase:** Phase 3 – Appointments  
**Status:** ✅ Implemented (ready for testing & deploy)  
**Branch:** `develop`  
**Production URL:** https://medpoint-ai.onrender.com  
**Swagger Docs:** https://medpoint-ai.onrender.com/api-docs  

---

## 1. Phase Objectives

| Objective | Status |
|-----------|--------|
| Appointment model with unique doctor + date + timeSlot | ✅ Completed |
| Prevent double-booking | ✅ Completed |
| Create / List / Get / Update / Cancel appointments | ✅ Completed |
| Role-based access (Admin, Nurse, Doctor) | ✅ Completed |
| Optional triageResult attachment | ✅ Completed |
| Audit logging on create / update / cancel | ✅ Completed |
| Appointment confirmation email (ready) | ✅ Completed |
| Swagger documentation | ✅ Completed |

---

## 2. Features Implemented

### 2.1 Appointment Management

**Base Path:** `/api/v1/appointments`

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/v1/appointments` | Admin, Nurse, Doctor | Book new appointment |
| GET | `/api/v1/appointments` | Admin, Nurse, Doctor | List (filters + pagination) |
| GET | `/api/v1/appointments/:id` | Admin, Nurse, Doctor | Get single appointment |
| PATCH | `/api/v1/appointments/:id` | Admin, Nurse, Doctor | Update / reschedule / change status |
| PATCH | `/api/v1/appointments/:id/cancel` | Admin, Nurse, Doctor | Cancel appointment |

**Key Features:**
- Unique compound index on `doctorId + date + timeSlot` (ignores cancelled)
- Status: `booked` | `completed` | `cancelled` | `no-show`
- Doctors can only see/update their own appointments
- Optional `triageResult` from GROQ can be attached at booking
- Soft cancel (status change, not hard delete)
- Audit trail on create / update / cancel

### 2.2 Time Slot Format
- Must be `HH:MM-HH:MM` (24-hour), e.g. `09:00-09:30`, `14:00-14:30`

### 2.3 Email
- `sendAppointmentConfirmation` is implemented and non-blocking.
- Currently patients only have phone – email is ready for when optional email field is added to Patient.

---

## 3. Security Applied

- JWT required on all routes
- Role checks via `authorize(...)`
- Zod validation with `.strict()`
- Double-booking prevention (application level + unique index)
- Doctors restricted to their own appointments
- No sensitive data leaked in responses

---

## 4. Testing Guide (cURL / Postman)

1. Login as Admin / Nurse / Doctor and get `accessToken`
2. Create appointment:

```bash
curl -X POST http://localhost:5000/api/v1/appointments \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "PATIENT_OBJECT_ID",
    "doctorId": "DOCTOR_USER_OBJECT_ID",
    "date": "2026-12-20",
    "timeSlot": "09:00-09:30",
    "notes": "Follow-up after triage"
  }'
```

3. List appointments:

```bash
curl "http://localhost:5000/api/v1/appointments?page=1&limit=10&status=booked" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

4. Cancel:

```bash
curl -X PATCH http://localhost:5000/api/v1/appointments/APPOINTMENT_ID/cancel \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 5. Files Added / Updated

| File | Change |
|------|--------|
| `src/models/Appointment.model.js` | New |
| `src/validations/appointment.validation.js` | New |
| `src/controllers/appointment.controller.js` | New |
| `src/routes/appointment.routes.js` | New |
| `src/services/email.service.js` | Added `sendAppointmentConfirmation` |
| `src/app.js` | Mounted `/api/v1/appointments` |
| `docs/PHASE3_DOCUMENTATION.md` | This file |

---

## 6. Next Phase Preview

**Phase 4 (planned):** Drug Inventory + Prescriptions + Low-stock email alerts + Queue system.
