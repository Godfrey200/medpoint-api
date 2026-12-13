# MedPoint AI – Phase 1 Documentation

**Project:** MedPoint AI – Clinic Management API  
**Phase:** Phase 1 – Foundation + Authentication + Swagger + Deployment  
**Status:** ✅ Completed & Deployed  
**Branch:** `develop` → merged to `main`  
**Production URL:** https://medpoint-ai.onrender.com  
**Swagger Docs:** https://medpoint-ai.onrender.com/api-docs  

---

## 1. Phase Objectives

| Objective | Status |
|-----------|--------|
| Exact folder structure (AGENTS.md) | ✅ Completed |
| Environment validation with Zod | ✅ Completed |
| MongoDB connection | ✅ Completed |
| Core utilities (ApiError, ApiResponse, asyncHandler) | ✅ Completed |
| Security middleware (helmet, CORS, sanitize, hpp, rate-limit) | ✅ Completed |
| User model + bcrypt (12 rounds) | ✅ Completed |
| JWT Access + Refresh tokens with rotation | ✅ Completed |
| Full Auth system (register, login, forgot, reset, refresh, me) | ✅ Completed |
| Auth + Role + Validate middlewares | ✅ Completed |
| Swagger / OpenAPI documentation | ✅ Completed |
| Render deployment | ✅ Completed |

---

## 2. Features Implemented

### 2.1 Project Foundation

- ES Modules (`"type": "module"`)
- Zod-validated environment variables (`src/config/env.js`)
- MongoDB connection with proper error handling
- Central error middleware (no stack traces in production)
- Health check endpoint: `GET /health`

### 2.2 Authentication System

**Base Path:** `/api/v1/auth`

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/register` | Public | Register staff (admin/doctor/nurse/pharmacist) |
| POST | `/login` | Public | Login → access + refresh tokens |
| POST | `/forgot-password` | Public | Send password reset email |
| POST | `/reset-password` | Public | Reset password with token |
| POST | `/refresh` | Public | Rotate tokens |
| GET | `/me` | Protected | Current user profile |

### 2.3 Security Features

| Control | Implementation |
|---------|----------------|
| Password hashing | bcryptjs, 12 salt rounds |
| Access Token | JWT, 15 minutes |
| Refresh Token | JWT, 7 days + stored on user (rotation) |
| Password Reset Token | SHA-256 hashed, expires in 10 minutes |
| Validation | Zod with `.strict()` |
| Rate Limiting | Global + stricter on `/auth` (10 attempts / 15 min) |
| Headers | helmet |
| CORS | Allowlist only (`CLIENT_URL`) |
| NoSQL Injection | express-mongo-sanitize |
| Parameter Pollution | hpp |
| Error handling | Central middleware, no leaks in production |

### 2.4 Roles

```
admin | doctor | nurse | pharmacist
```

RBAC middleware (`authorize(...roles)`) is ready for all later modules.

---

## 3. Key Files

| File | Purpose |
|------|---------|
| `src/config/env.js` | Zod-validated environment |
| `src/config/db.js` | MongoDB connection |
| `src/models/User.model.js` | User schema + password hashing |
| `src/utils/jwt.js` | Token generation & verification |
| `src/middlewares/auth.middleware.js` | `protect` |
| `src/middlewares/role.middleware.js` | `authorize` |
| `src/middlewares/validate.middleware.js` | Zod validation |
| `src/controllers/auth.controller.js` | Auth business logic |
| `src/routes/auth.routes.js` | Auth routes + Swagger |
| `src/config/swagger.js` | OpenAPI specification |
| `src/app.js` | Express app + security middleware |
| `src/server.js` | Server bootstrap |

---

## 4. Testing Summary

| Test | Result |
|------|--------|
| Register new user | ✅ 201 |
| Login | ✅ 200 + tokens |
| Get `/me` with valid token | ✅ 200 |
| Duplicate email | ✅ 400 |
| Invalid credentials | ✅ 401 |
| Validation errors | ✅ 400 with field messages |
| Protected route without token | ✅ 401 |
| Health check | ✅ 200 |
| Swagger UI | ✅ Working |

---

## 5. Deployment

- Platform: **Render**
- URL: https://medpoint-ai.onrender.com
- Docs: https://medpoint-ai.onrender.com/api-docs
- MongoDB Atlas Network Access: `0.0.0.0/0` required for free tier

---

## 6. Next Phase

**Phase 2** – Patients + GROQ AI Triage + Logging & Audit
