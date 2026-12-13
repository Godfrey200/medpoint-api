# MedPoint AI – Phase 4 Documentation

**Project:** MedPoint AI – Clinic Management API  
**Phase:** Phase 4 – Drug Inventory + Prescriptions  
**Status:** ✅ Implemented (ready for testing & deploy)  
**Branch:** `develop`  
**Production URL:** https://medpoint-ai.onrender.com  

---

## 1. Phase Objectives

| Objective | Status |
|-----------|--------|
| Drug model + inventory management | ✅ Completed |
| Drug CRUD + search + low-stock filter | ✅ Completed |
| Stock adjustment endpoint | ✅ Completed |
| Low-stock email alert | ✅ Completed |
| Prescription model | ✅ Completed |
| Create prescription with MongoDB transaction | ✅ Completed |
| Atomic stock reduction on prescription | ✅ Completed |
| Dispense / Cancel prescription | ✅ Completed |
| Full RBAC + Zod validation + Audit | ✅ Completed |

---

## 2. Features Implemented

### 2.1 Drug Inventory

**Base Path:** `/api/v1/drugs`

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/v1/drugs` | Admin, Pharmacist | Add drug |
| GET | `/api/v1/drugs` | Admin, Pharmacist, Doctor, Nurse | List + search + filters |
| GET | `/api/v1/drugs/:id` | Same | Get single drug |
| PATCH | `/api/v1/drugs/:id` | Admin, Pharmacist | Update details |
| DELETE | `/api/v1/drugs/:id` | Admin, Pharmacist | Soft delete |
| PATCH | `/api/v1/drugs/:id/stock` | Admin, Pharmacist | Adjust stock |

### 2.2 Prescriptions

**Base Path:** `/api/v1/prescriptions`

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/v1/prescriptions` | Admin, Doctor | Create prescription (reduces stock in transaction) |
| GET | `/api/v1/prescriptions` | Admin, Doctor, Pharmacist, Nurse | List with filters |
| GET | `/api/v1/prescriptions/:id` | Same | Get single |
| PATCH | `/api/v1/prescriptions/:id/status` | Admin, Doctor, Pharmacist | Dispense or cancel |

**Key Security Features:**
- MongoDB transaction guarantees that either both the prescription is created **and** stock is reduced, or neither happens.
- Insufficient stock → 400 error, transaction aborted.
- Doctors can only prescribe for their own appointments.
- Only Pharmacist/Admin can mark as `dispensed`.

---

## 3. Testing Summary

- Drug create, list, get, update, stock adjust, soft delete → tested and working
- Prescription create (with stock reduction), list, get, status update → ready for testing

---

## 4. Files Added

| File | Purpose |
|------|---------|
| `src/models/Drug.model.js` | Drug inventory |
| `src/models/Prescription.model.js` | Prescriptions |
| `src/validations/drug.validation.js` | Zod schemas for drugs |
| `src/validations/prescription.validation.js` | Zod schemas for prescriptions |
| `src/controllers/drug.controller.js` | Drug logic |
| `src/controllers/prescription.controller.js` | Prescription logic + transactions |
| `src/routes/drug.routes.js` | Drug routes + Swagger |
| `src/routes/prescription.routes.js` | Prescription routes + Swagger |
| `src/services/email.service.js` | Added `sendLowStockAlert` |
| `src/app.js` | Mounted both modules |

---

## 5. Next Phase Preview

**Phase 5 (optional / hardening):** Queue system, refresh token rotation, index optimization, production hardening, final documentation & lecturer demo.
