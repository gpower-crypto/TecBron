# Universal Conductor - Complete Web UI

## 🎯 Overview

The Universal Conductor now has a complete 4-phase web interface for transforming Figma designs into production-ready applications.

## 🏗️ Architecture

### Backend (`conductor/server.ts`)
- **Express API** running on `http://localhost:4000`
- **SSE Streaming** for real-time build progress
- **10 API Endpoints** supporting all phases

### Frontend (`web/`)
- **Vite + React + TypeScript**
- **React Router** for multi-page navigation
- **4 Complete Pages** with premium UI

## 📄 Pages

### 1. Landing Page (`/`)
**Features:**
- Figma URL/key input with auto-extraction
- Real-time cache status checking
- Beautiful gradient hero section
- Feature cards
- Smooth animations

**Flow:**
1. User pastes Figma URL
2. System checks if design is cached
3. Displays status badge (Cached / Will Fetch)
4. User clicks "Analyze Design"
5. → Navigates to Interview

---

### 2. Interview Page (`/interview/:fileKey`)
**Features:**
- Chat-style agent conversation
- Typing animations (3-dot indicator)
- Quick-select option buttons (a, b, c, d)
- Progress bar at top
- Auto-scrolling messages
- 4 questions about project requirements

**Flow:**
1. Agent welcomes user
2. Asks 4 questions:
   - Application type
   - Frontend framework
   - Backend needs
   - Styling approach
3. User clicks options (animated)
4. Agent generates plan
5. → Navigates to Plan Review

---

### 3. Plan Review Page (`/review/:fileKey`)
**Features:**
- **Sidebar:** Flow cards with:
  - Icons, phase numbers
  - Frame tags
  - Dependencies
  - "Provides" list
- **Main Panel:** Markdown rendering
- **Inline Editing:** Click "Edit" to modify plan
- **Action Buttons:**
  - Back to Interview
  - Approve & Build

**Flow:**
1. Loads `build_plan.md` (markdown)
2. Loads `internal_plan.json` (flows)
3. Displays both views side-by-side
4. User reviews, optionally edits
5. User clicks "Approve & Build"
6. → Navigates to Build Progress

---

### 4. Build Progress Page (`/build/:fileKey`)
**Features:**
- **Dark theme** (terminal-like)
- **Circular progress** indicator (overall %)
- **Flow sidebar:**
  - Real-time status (pending/building/complete/error)
  - Progress bars per flow
  - Current file being built
  - Retry buttons (on error)
- **Main panel:**
  - Live streaming logs (SSE)
  - Color-coded (info/success/error)
  - Timestamps
  - Auto-scroll
- **Tabs:** Logs / Code Preview / Component Tree

**Flow:**
1. Connects to SSE stream (`/api/build/stream/:fileKey`)
2. Receives real-time updates
3. Updates UI as build progresses
4. Shows completion or errors

## 🔌 API Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/health` | Health check |
| GET | `/api/cache/status/:fileKey` | Check if design cached |
| POST | `/api/ingest` | Fetch from Figma (Phase 0) |
| GET | `/api/plan/:fileKey` | Get markdown plan |
| GET | `/api/plan/internal/:fileKey` | Get JSON internal plan |
| POST | `/api/plan/generate` | Generate plan (Phase 1+1.5) |
| POST | `/api/plan/save` | Save edited plan |
| POST | `/api/build/start` | Start build (Phase 4) |
| GET | `/api/build/status/:fileKey` | Get build status |
| GET | `/api/build/stream/:fileKey` | SSE stream for live updates |

## 🚀 Running the System

### Terminal 1: Backend
```bash
npm run start:server
```
→ API runs on `http://localhost:4000`

### Terminal 2: Frontend
```bash
cd web
npm run dev
```
→ UI runs on `http://localhost:5173`

### Terminal 3: Initial Ingestion (if needed)
```bash
npx tsx scripts/ingest-figma.ts mpUju8jQNgo3YvulsV63mR
```

## 🎨 Design System

- **Primary Gradient:** `#667eea` → `#764ba2`
- **Font:** System fonts (Inter, Roboto)
- **Animations:** Smooth transitions (0.2s)
- **Dark Mode:** Build progress page only
- **Spacing:** Consistent 1rem grid

## ✅ Current Status

- ✅ Landing Page - Complete
- ✅ Interview Page - Complete with typing animations
- ✅ Plan Review - Complete with flow cards
- ✅ Build Progress - Complete with SSE streaming
- ✅ Backend API - All 10 endpoints implemented
- ✅ Routing - Multi-page navigation working

## 🔜 Next Steps

- Implement actual build logic (currently simulated)
- Add component tree visualization
- Add code preview with syntax highlighting
- Error recovery and retry logic
- WebSocket fallback for SSE
- Authentication (if needed)
