# Deploying MedPoint AI to Render

## 1. Prepare the repository

Make sure these files are committed:

- `package.json` (with `"start": "node src/server.js"`)
- All source code under `src/`
- `.gitignore` (must ignore `.env`)

```bash
git add .
git commit -m "feat: complete Week 1 – Auth + Swagger"
git push origin feat/initial-api-setup
```

## 2. Create a Web Service on Render

1. Go to [https://dashboard.render.com](https://dashboard.render.com)
2. Click **New +** → **Web Service**
3. Connect your GitHub repository
4. Configure:

| Setting          | Value                          |
|------------------|--------------------------------|
| Name             | `medpoint-ai`                  |
| Region           | Choose closest (e.g. Frankfurt)|
| Branch           | `feat/initial-api-setup` or `main` |
| Runtime          | Node                           |
| Build Command    | `npm install`                  |
| Start Command    | `npm start`                    |
| Instance Type    | Free                           |

## 3. Add Environment Variables

In the Render dashboard → Environment → Add the following:

```
NODE_ENV=production
PORT=10000

MONGODB_URI=your_mongodb_atlas_connection_string

JWT_ACCESS_SECRET=your_long_random_secret_min_32_chars
JWT_REFRESH_SECRET=another_long_random_secret_min_32_chars
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

GROQ_API_KEY=your_groq_key
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_gmail_app_password
EMAIL_FROM=MedPoint AI <your_email@gmail.com>

CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...

CLIENT_URL=https://your-frontend-url.com
```

**Important security notes:**
- Never commit the real `.env` file
- Generate strong JWT secrets (you can use `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`)
- On MongoDB Atlas → Network Access → allow `0.0.0.0/0` (or Render’s IPs)

## 4. Deploy

Click **Create Web Service**.  
Render will build and deploy automatically.

After deployment your API will be available at:

```
https://medpoint-ai.onrender.com
```

Swagger docs:

```
https://medpoint-ai.onrender.com/api-docs
```

Health check:

```
https://medpoint-ai.onrender.com/health
```

## 5. Post-deploy checklist

- [ ] `/health` returns 200
- [ ] `/api-docs` loads Swagger UI
- [ ] Register + Login work
- [ ] `/api/v1/auth/me` works with Bearer token
