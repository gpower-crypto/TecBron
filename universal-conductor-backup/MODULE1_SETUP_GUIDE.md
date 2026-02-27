# Module 1: Authentication Setup Guide

## What We've Built

✅ **Backend:**
- `conductor/auth/supabase.ts` - Supabase client configuration
- `conductor/auth/middleware.ts` - JWT verification middleware
- `conductor/auth/routes.ts` - Auth API endpoints (signup, login, logout, etc.)
- `conductor/server.ts` - Updated with auth routes
- `supabase-schema.sql` - Complete database schema

✅ **Frontend:**
- `design-system-pro/lib/supabase.ts` - Supabase client
- `design-system-pro/lib/api.ts` - API client with auth
- `design-system-pro/context/AuthContext.tsx` - Real auth (replaced mock)

✅ **Configuration:**
- `.env.example` - Backend environment variables template
- `design-system-pro/.env.example` - Frontend environment variables template
- `package.json` - Updated with @supabase/supabase-js

---

## Step-by-Step Setup

### Step 1: Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign up/login
2. Click **"New Project"**
3. Fill in details:
   - **Organization:** Select or create
   - **Name:** `universal-conductor`
   - **Database Password:** Generate strong password (save it!)
   - **Region:** Choose closest to you
4. Click **"Create new project"**
5. Wait ~2 minutes for provisioning

### Step 2: Run Database Schema

1. In Supabase dashboard, go to **SQL Editor**
2. Click **"New query"**
3. Open `supabase-schema.sql` in this directory
4. Copy the entire file content
5. Paste into SQL Editor
6. Click **"Run"** or press `Ctrl/Cmd + Enter`
7. You should see ✅ "Success. No rows returned"

This creates:
- `profiles` table (user profiles)
- `projects` table
- `generations` table
- `chat_messages` table
- `version_snapshots` table
- `subscriptions` table
- `usage` table
- Row Level Security (RLS) policies
- Triggers for auto-creating profiles

### Step 3: Get API Credentials

1. Go to **Settings → API** in Supabase
2. Copy these values:

```
Project URL: https://xxxxxxxxxxxxx.supabase.co
anon public key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
service_role key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

⚠️ **IMPORTANT:**
- `anon public` - Safe to expose in frontend
- `service_role` - **KEEP SECRET!** Never expose in frontend

### Step 4: Configure Backend Environment

1. Create `.env` file in project root:

```bash
cd universal-conductor
cp .env.example .env
```

2. Edit `.env` and add your Supabase credentials:

```bash
# Server
PORT=3001
NODE_ENV=development

# Supabase
SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...  # service_role key

# AI (your existing keys)
GOOGLE_API_KEY=your_gemini_key_here

# Figma (your existing key)
FIGMA_API_KEY=your_figma_key_here

# Frontend URL
FRONTEND_URL=http://localhost:5173

# CORS
CORS_ORIGIN=http://localhost:5173
```

### Step 5: Configure Frontend Environment

1. Create `.env` file in `design-system-pro/`:

```bash
cd design-system-pro
cp .env.example .env
```

2. Edit `design-system-pro/.env`:

```bash
# Backend API
VITE_API_URL=http://localhost:3001

# Supabase
VITE_SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...  # anon public key
```

### Step 6: Install Dependencies

**Backend:**
```bash
cd universal-conductor
npm install
```

This installs:
- `@supabase/supabase-js` - Supabase SDK

**Frontend:**
```bash
cd design-system-pro
npm install
```

This installs:
- `@supabase/supabase-js` - Supabase SDK

### Step 7: Start Servers

**Terminal 1 - Backend:**
```bash
cd universal-conductor
npm run server
```

You should see:
```
🚀 Universal Conductor API running on port 3001
   Health: http://localhost:3001/health
   API Info: http://localhost:3001/api
```

**Terminal 2 - Frontend:**
```bash
cd design-system-pro
npm run dev
```

You should see:
```
VITE v6.2.0  ready in 500 ms

➜  Local:   http://localhost:5173/
```

---

## Step 8: Test Authentication

### Test 1: Health Check
```bash
curl http://localhost:3001/health
```
Expected: `{"status":"ok","timestamp":"..."}`

### Test 2: API Info
```bash
curl http://localhost:3001/api
```
Expected: JSON with all endpoints listed

### Test 3: Sign Up
```bash
curl -X POST http://localhost:3001/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "name": "Test User"
  }'
```

Expected:
```json
{
  "user": {
    "id": "...",
    "email": "test@example.com",
    "name": "Test User"
  },
  "session": {
    "access_token": "...",
    "refresh_token": "..."
  },
  "message": "Account created successfully. Please check your email to verify your account."
}
```

### Test 4: Sign In
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

Expected:
```json
{
  "user": {
    "id": "...",
    "email": "test@example.com",
    "name": "Test User",
    "subscription": "free",
    "credits": 2
  },
  "session": {
    "access_token": "eyJ...",
    "refresh_token": "...",
    "expires_at": ...
  }
}
```

### Test 5: Get Current User (with token)
```bash
curl http://localhost:3001/api/auth/me \
  -H "Authorization: Bearer eyJ..."  # Use access_token from login
```

Expected:
```json
{
  "user": {
    "id": "...",
    "email": "test@example.com",
    "name": "Test User",
    "subscription": "free",
    "credits": 2,
    "figmaConnected": false,
    "createdAt": "..."
  }
}
```

### Test 6: Frontend UI Test

1. Open http://localhost:5173
2. Click **"Sign Up"** or navigate to `/signup`
3. Enter email, password, name
4. Click "Create Account"
5. You should be redirected to `/home`
6. Check if user avatar/name appears in header

---

## Verify Everything Works

### ✅ Checklist

- [ ] Supabase project created
- [ ] Database schema applied successfully
- [ ] Backend `.env` configured with Supabase credentials
- [ ] Frontend `.env` configured with Supabase credentials
- [ ] Dependencies installed (backend + frontend)
- [ ] Backend server running on port 3001
- [ ] Frontend dev server running on port 5173
- [ ] Sign up creates new user
- [ ] Sign in returns access token
- [ ] Protected `/api/auth/me` endpoint works with token
- [ ] Frontend signup/login pages work
- [ ] User session persists across page refresh

---

## Troubleshooting

### "Missing Supabase environment variables"
- Check `.env` file exists
- Verify `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` are set
- No trailing spaces or quotes

### "Invalid or expired token"
- Make sure you're using the `access_token` from login response
- Check token is in format: `Authorization: Bearer eyJ...`
- Token expires after 1 hour - login again

### "Error fetching user profile"
- Check database schema was applied correctly
- Verify Row Level Security (RLS) policies exist:
  ```sql
  SELECT * FROM pg_policies WHERE tablename = 'profiles';
  ```

### Email verification not working
- Go to **Authentication → Email Templates** in Supabase
- Customize email templates if needed
- For development, you can disable email verification:
  ```sql
  -- In Supabase SQL Editor
  UPDATE auth.users SET email_confirmed_at = NOW() WHERE email = 'test@example.com';
  ```

---

## What's Next?

Once authentication is working, we can proceed to:

1. **Module 2: Figma Integration** - Connect OAuth
2. **Module 3: Project Management** - CRUD operations
3. **Module 5: Code Generation** - Connect to pipeline with auth
4. **Module 6: Sandpack Preview** - Add in-browser code preview

---

## API Endpoints Reference

| Endpoint | Method | Auth Required | Description |
|----------|--------|---------------|-------------|
| `/api/auth/signup` | POST | No | Create new account |
| `/api/auth/login` | POST | No | Sign in |
| `/api/auth/logout` | POST | Yes | Sign out |
| `/api/auth/me` | GET | Yes | Get current user |
| `/api/auth/reset-password` | POST | No | Request password reset |
| `/api/auth/update-password` | POST | Yes | Update password |
| `/api/auth/profile` | PUT | Yes | Update profile |

---

**Questions or issues?** Let me know and I'll help debug!
