# medpoint-api
MedPoint AI – Clinic Management API

Secure REST API for small clinics in Kampala, Uganda.
Capstone Project – TechCrush Backend.

Stack





Node.js 20+



Express.js



MongoDB + Mongoose



JWT (Access + Refresh Token Rotation)



Zod validation



GROQ AI (triage)



Nodemailer



Cloudinary (patient photos)

Quick Start (Week 1 Days 1-2)

# 1. Install dependencies
npm install

# 2. Create environment file
cp .env.example .env
# → Fill in real values (MongoDB Atlas, JWT secrets, etc.)

# 3. Start development server
npm run dev

Health check:

curl http://localhost:5000/health

Folder Structure

src/
  config/          # env, db, cloudinary
  controllers/
  routes/
  models/
  services/        # GROQ, email, queue
  middlewares/     # auth, role, validate, error
  validations/     # Zod schemas
  utils/           # ApiError, ApiResponse, asyncHandler
  app.js
  server.js

Implementation Roadmap





Week 1: Foundation + Auth



Week 2: Patients + Triage AI + Appointments



Week 3: Queue + Drugs + Inventory



Week 4: Prescriptions + Transactions + Reports



Week 5: Hardening + Docs + Defense

Security Highlights





bcryptjs (12 rounds)



JWT 15m access + 7d refresh with rotation



RBAC middleware



Zod + express-mongo-sanitize + helmet + hpp + rate limiting



MongoDB transactions for stock changes



Never send patient name/phone to GROQ

See AGENTS.md and the Architectural & Security Design document for full rules.
