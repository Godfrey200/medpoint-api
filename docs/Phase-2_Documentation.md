# MedPoint AI – Week 2 Phase Documentation

**Project:** MedPoint AI – Clinic Management API  
**Phase:** Phase 2 – Patients + AI Triage  
**Status:** ✅ Completed & Deployed  
**Branch:** `develop` → merged to `main`  
**Production URL:** https://medpoint-ai.onrender.com  
**Swagger Docs:** https://medpoint-ai.onrender.com/api-docs  

---

## 1. Phase Objectives

| Objective | Status |
|-----------|--------|
| Patient CRUD with search & pagination | ✅ Completed |
| Role-based access control for patients | ✅ Completed |
| Soft delete (no hard delete) | ✅ Completed |
| Winston logger + Audit trail | ✅ Completed |
| GROQ AI Symptom Triage | ✅ Completed |
| Anonymized data sent to AI (no name/phone) | ✅ Completed |
| Safe fallback when GROQ fails | ✅ Completed |
| Swagger documentation for new endpoints | ✅ Completed |
| Deployed to Render | ✅ Completed |

---

## 2. Features Implemented

### 2.1 Patient Management

**Base Path:** `/api/v1/patients`

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/v1/patients` | Admin, Nurse | Register new patient |
| GET | `/api/v1/patients` | Admin, Nurse, Doctor | List patients (paginated + search) |
| GET | `/api/v1/patients/:id` | Admin, Nurse, Doctor | Get single patient |
| PATCH | `/api/v1/patients/:id` | Admin, Nurse | Update patient |
| DELETE | `/api/v1/patients/:id` | Admin only | Soft delete (`isActive = false`) |

**Key Features:**
- Unique phone number validation (Ugandan format supported)
- Search by name or phone (`?search=`)
- Pagination (`?page=1&limit=10`)
- `createdBy` automatically set from the logged-in user
- Soft delete only (records are never hard-deleted)

### 2.2 AI Symptom Triage (GROQ)

**Endpoint:** `POST /api/v1/triage`  
**Access:** Admin, Nurse, Doctor

**Input (anonymized only):**
```json
{
  "symptoms": "High fever, severe headache and neck stiffness for 2 days",
  "age": 28,
  "gender": "female"
}
```

**Successful Output Example:**
```json
{
  "triage": {
    "urgency": "HIGH",
    "suggestedDepartment": "Emergency",
    "summary": "28-year-old female with high fever, severe headache, and neck stiffness lasting 2 days",
    "questionsForDoctor": [
      "What immediate diagnostic tests are recommended?",
      "Should I be admitted for observation?",
      "What imaging or lumbar puncture is indicated?"
    ]
  },
  "disclaimer": "This is an AI-assisted triage suggestion only. It is NOT a medical diagnosis. A qualified clinician must make the final decision."
}
```

**Security & Reliability Rules Applied:**
- Only `symptoms`, `age`, and `gender` are sent to GROQ
- Patient name and phone are **never** accepted or forwarded
- GROQ response is validated with Zod
- If GROQ fails for any reason → automatic fallback to `urgency: "MEDIUM"`
- API never crashes because of AI service issues
- Current model: `openai/gpt-oss-20b` (previous model `llama-3.3-70b-versatile` was deprecated by Groq)

---

## 3. New Files Added in Week 2

```
src/
├── models/
│   ├── Patient.model.js
│   └── AuditLog.model.js
├── controllers/
│   ├── patient.controller.js
│   └── triage.controller.js
├── routes/
│   ├── patient.routes.js
│   └── triage.routes.js
├── validations/
│   ├── patient.validation.js
│   └── triage.validation.js
├── services/
│   ├── audit.service.js
│   └── groq.service.js
└── utils/
    └── logger.js
```

---

## 4. Security Highlights (Phase-2)

| Control | Implementation |
|---------|----------------|
| Authentication | JWT required on all patient & triage routes |
| Authorization | RBAC using `authorize()` middleware |
| Input Validation | Zod schemas with `.strict()` |
| AI Data Privacy | Only symptoms + age + gender sent to GROQ |
| Audit Trail | Patient create / update / delete actions logged |
| Structured Logging | Winston logger (no raw `console.log` in production paths) |
| Soft Delete | Patients are deactivated, never permanently removed |
| Error Handling | Central error middleware + safe GROQ fallback |

---

## 5. Testing Summary

| Test Case | Result |
|-----------|--------|
| Create patient | ✅ 201 |
| Duplicate phone rejection | ✅ 400 |
| List patients + pagination + search | ✅ 200 |
| Get single patient | ✅ 200 |
| Update patient | ✅ 200 |
| Soft delete patient | ✅ 200 |
| Triage with valid symptoms | ✅ 200 (returns HIGH when appropriate) |
| Triage fallback when GROQ fails | ✅ 200 (returns MEDIUM) |
| Unauthorized access | ✅ 401 |
| Insufficient role | ✅ 403 |

---

## 6. Deployment Information

- **Platform:** Render  
- **Live URL:** https://medpoint-ai.onrender.com  
- **Swagger UI:** https://medpoint-ai.onrender.com/api-docs  
- **Health Check:** https://medpoint-ai.onrender.com/health  

**Notes:**
- Free Render instances spin down after inactivity. The first request after sleep can take 30–60 seconds.
- MongoDB Atlas Network Access must include `0.0.0.0/0` (or Render IPs) for the deployment to connect successfully.

---

## 7. How to Test on Production

```bash
# 1. Login
curl -X POST https://medpoint-ai.onrender.com/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@medpoint.ug","password":"SecurePass123"}'

# 2. Create Patient
curl -X POST https://medpoint-ai.onrender.com/api/v1/patients \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "fullName": "Nakato Grace",
    "phone": "0700123999",
    "gender": "female",
    "dob": "1995-06-15",
    "bloodGroup": "O+"
  }'

# 3. AI Triage
curl -X POST https://medpoint-ai.onrender.com/api/v1/triage \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "symptoms": "High fever, severe headache and neck stiffness for 2 days",
    "age": 28,
    "gender": "female"
  }'
```

---

## 8. Items Deferred to Later Weeks

| Item | Planned For |
|------|-------------|
| JWT Refresh Token Rotation improvements | Phase 5 |
| MongoDB index optimization | Phase 5 |
| npm audit vulnerability cleanup | Phase 5 |
| Appointment system | Phase 2 Days 5–7 / continuing |
| Queue management | Phase 3 |
| Drug inventory + low-stock alerts | Phase 3 |
| Prescriptions with MongoDB transactions | Phase 4 |

---

## 9. Phase Conclusion

Week 2 successfully delivered:

- A secure and fully functional **Patient Management** module
- A production-ready **AI Triage** service using GROQ with strong privacy and reliability guarantees
- Professional logging and audit capabilities
- Successful deployment to Render

The system is ready for the next phase: **Appointments**.

---

**Document prepared for:** TechCrush Capstone – MedPoint AI  
**Phase:** Phase 2  
**Date:** December 2026
