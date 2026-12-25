# MedPoint AI – Phase 5 Documentation

**Project:** MedPoint AI – Clinic Management API  
**Phase:** Phase 5 – Queue Management  
**Status:** ✅ Implemented (ready for testing)  
**Branch:** `develop`  
**Production URL:** https://medpoint-ai.onrender.com  

---

## 1. Phase Objectives

| Objective | Status |
|-----------|--------|
| Queue model with ticket numbers | ✅ Completed |
| Add patient to queue (with optional appointment) | ✅ Completed |
| Priority from triage urgency (HIGH/MEDIUM/LOW) | ✅ Completed |
| Prevent duplicate active queue entries | ✅ Completed |
| List queue sorted by priority + ticket | ✅ Completed |
| Call / Start / Complete / Skip / Cancel | ✅ Completed |
| “Next patient” helper endpoint | ✅ Completed |
| RBAC (Nurse/Admin manage, Doctor participate) | ✅ Completed |
| Audit logging | ✅ Completed |

---

## 2. Features Implemented

### Queue Management

**Base Path:** `/api/v1/queue`

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/v1/queue` | Admin, Nurse | Add patient to queue |
| GET | `/api/v1/queue` | Admin, Nurse, Doctor | List queue (filters + pagination) |
| GET | `/api/v1/queue/next` | Admin, Nurse, Doctor | Get next highest-priority waiting patient |
| GET | `/api/v1/queue/:id` | Admin, Nurse, Doctor | Get single entry |
| PATCH | `/api/v1/queue/:id/status` | Admin, Nurse, Doctor | Update status |

**Status flow:**
```
waiting → called → in-progress → completed
                ↘ skipped
                ↘ cancelled
```

**Priority:**
- Automatically taken from linked appointment’s triage result when available
- Otherwise defaults to `MEDIUM` (or value sent by nurse)

**Ticket numbers:** Reset daily (start from 1 each day).

---

## 3. Security Applied

- JWT required on all routes
- Only Admin & Nurse can add patients to the queue
- Doctors can view and update status of their patients / unassigned waiting patients
- Duplicate active entries blocked
- Zod validation + audit trail

---

## 4. Testing Guide (Quick)

1. Login as **Nurse** or **Admin**
2. Add patient:
```json
POST /api/v1/queue
{
  "patientId": "...",
  "appointmentId": "...",   // optional
  "priority": "HIGH",       // optional
  "notes": "Walk-in"
}
```
3. List: `GET /api/v1/queue?status=waiting`
4. Next: `GET /api/v1/queue/next`
5. Call patient:
```json
PATCH /api/v1/queue/:id/status
{ "status": "called" }
```
6. Complete:
```json
{ "status": "completed" }
```

---

## 5. Files Added

| File | Purpose |
|------|---------|
| `src/models/Queue.model.js` | Queue schema |
| `src/validations/queue.validation.js` | Zod schemas |
| `src/controllers/queue.controller.js` | Business logic |
| `src/routes/queue.routes.js` | Routes + Swagger |
| `src/app.js` | Mounted at `/api/v1/queue` |
| `docs/PHASE5_DOCUMENTATION.md` | This file |
| `docs/PHASE1_DOCUMENTATION.md` | Phase 1 docs (created in same session) |

---

## 6. Project Completion Status

| Phase | Module | Status |
|-------|--------|--------|
| 1 | Foundation + Auth + Swagger + Deploy | ✅ |
| 2 | Patients + GROQ Triage + Logging | ✅ |
| 3 | Appointments | ✅ |
| 4 | Drugs + Prescriptions | ✅ |
| 5 | Queue | ✅ |

The core clinic workflow is now complete:

**Staff Auth → Patient Registration → AI Triage → Appointment → Queue → Consultation → Prescription → Dispense → Inventory**
