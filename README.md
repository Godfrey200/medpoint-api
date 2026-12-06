# MedPoint AI – Clinic Management API

Secure REST API for small clinics in Kampala, Uganda.  
**Capstone Project – TechCrush Backend**

## Stack
- Node.js 20+
- Express.js
- MongoDB + Mongoose
- JWT (Access + Refresh Token Rotation)
- Zod validation
- GROQ AI (triage) – coming in Week 2
- Nodemailer
- Cloudinary (patient photos)
- Swagger / OpenAPI

## Current Status (Week 1 Complete)

✅ Project foundation + security middleware  
✅ User model + Auth system (register, login, forgot/reset password, refresh, me)  
✅ JWT + bcrypt (12 rounds) + RBAC middleware  
✅ Swagger documentation  
✅ Ready for Render deployment  

## Quick Start

```bash
# 1. Install
npm install

# 2. Environment
cp .env.example .env
# → Fill in real values

# 3. Run
npm run dev
```

- Health:      http://localhost:5000/health
- Swagger UI:  http://localhost:5000/api-docs
- OpenAPI JSON: http://localhost:5000/api-docs.json

## Auth Endpoints

| Method | Endpoint                        | Auth     | Description                  |
|--------|---------------------------------|----------|------------------------------|
| POST   | `/api/v1/auth/register`         | Public   | Register staff               |
| POST   | `/api/v1/auth/login`            | Public   | Login → tokens               |
| POST   | `/api/v1/auth/forgot-password`  | Public   | Request reset email          |
| POST   | `/api/v1/auth/reset-password`   | Public   | Reset password with token    |
| POST   | `/api/v1/auth/refresh`          | Public   | Refresh tokens               |
| GET    | `/api/v1/auth/me`               | Bearer   | Current user profile         |

## Folder Structure

```
src/
├── config/          # env, db, cloudinary, swagger
├── controllers/
├── routes/
├── models/
├── services/        # email, (later: groq, queue)
├── middlewares/     # auth, role, validate, error
├── validations/     # Zod schemas
├── utils/           # ApiError, ApiResponse, asyncHandler, jwt
├── app.js
└── server.js
```

## Security Highlights

- bcryptjs (12 rounds)
- JWT Access (15m) + Refresh (7d) with rotation
- Password reset tokens hashed (SHA-256), expire in 10 min
- Zod validation with `.strict()`
- helmet, cors allowlist, express-mongo-sanitize, hpp
- Rate limiting (global + stricter on auth)
- Central error handler (no stack traces in production)

## Deployment

See [DEPLOY.md](./DEPLOY.md) for full Render deployment instructions.

## Roadmap

| Week | Focus                                      | Status     |
|------|--------------------------------------------|------------|
| 1    | Foundation + Auth + Swagger                | ✅ Done    |
| 2    | Patients + GROQ Triage + Appointments      | Next       |
| 3    | Queue + Drugs + Inventory                  | Pending    |
| 4    | Prescriptions + Transactions + Reports     | Pending    |
| 5    | Hardening + Docs + Defense                 | Pending    |

## License
ISC
