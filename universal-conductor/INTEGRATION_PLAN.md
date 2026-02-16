# Universal Conductor - Full Integration Plan

## Current State Summary

### Backend (Universal Conductor) - What We Have
| Component | Status | Description |
|-----------|--------|-------------|
| Engine Agent | ✅ Complete | LangGraph ReAct agent with Gemini Flash |
| Session Memory | ✅ Complete | Conversation memory per session ID |
| Quick Pipeline | ✅ Complete | Fast generation for simple requests |
| Full Pipeline | ✅ Complete | Figma-to-code with flow mapping |
| Router | ✅ Complete | AI-powered pipeline selection |
| SSE Streaming | ✅ Complete | Real-time progress events |
| Express Server | ✅ Complete | API endpoints ready |
| Sandpack Formatter | ✅ Complete | Files formatted for preview |

### Frontend (design-system-pro) - What We Have
| Component | Status | Description |
|-----------|--------|-------------|
| UI Components | ✅ Complete | Full design system (Button, Input, Card, etc.) |
| Routing | ✅ Complete | React Router with lazy loading |
| Layouts | ✅ Complete | AppLayout, PublicLayout |
| Auth Context | ⚠️ Mock | Simulated login/logout |
| Toast System | ✅ Complete | Notification system |
| Protected Routes | ✅ Complete | Route guards |
| Chat UI | ✅ Complete | Message components for AI chat |
| Figma Modal | ⚠️ Mock | UI exists, no API integration |
| Project Dashboard | ⚠️ Mock | UI exists, mock data |
| Code Viewer | ⚠️ Mock | UI exists, no real files |
| Terminal/Logs | ⚠️ Mock | UI exists, hardcoded logs |

---

## Integration Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                           FRONTEND                                   │
│                    (Vercel - design-system-pro)                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐            │
│  │  Auth    │  │  Chat    │  │ Preview  │  │ Projects │            │
│  │  Pages   │  │  Panel   │  │ Sandpack │  │Dashboard │            │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘            │
└───────┼─────────────┼─────────────┼─────────────┼───────────────────┘
        │             │             │             │
        │    HTTPS    │     SSE     │   REST      │
        ▼             ▼             ▼             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                           BACKEND                                    │
│                    (Railway - Express Server)                        │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐            │
│  │ Supabase │  │  SSE     │  │ Conductor│  │  Stripe  │            │
│  │   Auth   │  │ Endpoint │  │   API    │  │  Webhook │            │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘            │
└───────┼─────────────┼─────────────┼─────────────┼───────────────────┘
        │             │             │             │
        ▼             ▼             ▼             ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│   Supabase   │ │   Gemini     │ │    Figma     │ │    Stripe    │
│  (Auth + DB) │ │  Flash API   │ │     API      │ │   Payments   │
└──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘
```

---

## Module Implementation Plan

### MODULE 1: Authentication & User Management
**Priority: CRITICAL (Must be first)**

#### What Exists
- Login/Signup UI pages (design-system-pro/pages/Login.tsx, Signup.tsx)
- AuthContext with mock login
- ProtectedRoute component
- Forgot password page UI

#### What Needs Building

**Backend (conductor/auth/)**
```
conductor/
├── auth/
│   ├── supabase.ts          # Supabase client initialization
│   ├── middleware.ts         # JWT verification middleware
│   └── routes.ts             # Auth API routes
```

**Frontend Changes**
```
design-system-pro/
├── lib/
│   ├── supabase.ts          # Supabase client for frontend
│   └── api.ts               # API client with auth headers
├── context/
│   └── AuthContext.tsx      # Replace mock with Supabase
```

#### API Endpoints
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/auth/signup` | POST | Create user account |
| `/auth/login` | POST | Sign in user |
| `/auth/logout` | POST | Sign out user |
| `/auth/me` | GET | Get current user |
| `/auth/reset-password` | POST | Request password reset |
| `/auth/update-password` | POST | Update password |
| `/auth/verify-email` | GET | Verify email token |

#### Database Schema (Supabase)
```sql
-- Users table (extends Supabase auth.users)
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  email TEXT,
  name TEXT,
  avatar_url TEXT,
  figma_connected BOOLEAN DEFAULT FALSE,
  figma_token TEXT, -- encrypted
  subscription_tier TEXT DEFAULT 'free',
  credits_remaining INTEGER DEFAULT 2,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see/edit their own profile
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);
```

---

### MODULE 2: Figma Integration
**Priority: HIGH (Core feature)**

#### What Exists
- FigmaImportModal component (UI ready)
- Frame selection interface
- Mock frame data

#### What Needs Building

**Backend**
```
conductor/
├── figma/
│   ├── oauth.ts             # Figma OAuth flow
│   ├── api.ts               # Figma API wrapper
│   ├── cache.ts             # Frame caching (Redis/Supabase)
│   └── routes.ts            # Figma API routes
```

#### API Endpoints
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/figma/oauth/start` | GET | Start OAuth flow |
| `/figma/oauth/callback` | GET | OAuth callback |
| `/figma/token` | POST | Save PAT (alternative) |
| `/figma/files/:fileKey` | GET | Get file info |
| `/figma/files/:fileKey/frames` | GET | List frames |
| `/figma/disconnect` | POST | Remove Figma connection |

#### Integration Flow
```
1. User enters Figma URL or connects OAuth
2. Backend fetches file metadata
3. Frame list displayed in modal
4. User selects frames
5. Backend caches design data (depth-3)
6. Ready for generation
```

---

### MODULE 3: Project Management
**Priority: HIGH**

#### What Exists
- Dashboard page with project grid
- Project cards with status
- Search and filter UI

#### What Needs Building

**Database Schema**
```sql
CREATE TABLE public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id),
  name TEXT NOT NULL,
  description TEXT,
  figma_file_key TEXT,
  figma_frames JSONB,
  status TEXT DEFAULT 'idle', -- idle, generating, complete, failed
  output_dir TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id),
  prompt TEXT,
  pipeline TEXT, -- quick or full
  status TEXT,
  files_created JSONB,
  sandpack_files JSONB,
  duration_ms INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### API Endpoints
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/projects` | GET | List user's projects |
| `/projects` | POST | Create project |
| `/projects/:id` | GET | Get project details |
| `/projects/:id` | DELETE | Delete project |
| `/projects/:id/generations` | GET | List generations |

---

### MODULE 4: AI Plan Generation (Router Flow)
**Priority: HIGH**

#### What Exists (Backend)
- Router with AI-powered decision making
- Flow mapper for Figma analysis
- Plan writer for build plans

#### What Needs Building

**Frontend Integration**
- Connect PlanMessage component to real plan data
- Display estimated time and frame count
- Show plan card with flow breakdown

#### API Flow
```
POST /api/generate/stream
  ↓
Router analyzes complexity
  ↓
If full pipeline:
  - SSE: { type: 'plan', data: BuildPlan }
  - User sees plan card
  - Generation continues automatically
```

---

### MODULE 5: Code Generation
**Priority: CRITICAL (Core feature)**

#### What Exists
- Backend: Full generation pipeline
- Frontend: GenerationMessage component, Terminal component

#### What Needs Building

**Frontend**
- SSE client hook for streaming
- Real-time step display
- Progress percentage calculation

```typescript
// design-system-pro/hooks/useGenerateStream.ts
export function useGenerateStream() {
  const [status, setStatus] = useState<'idle' | 'streaming' | 'complete'>('idle');
  const [progress, setProgress] = useState<string[]>([]);
  const [plan, setPlan] = useState<BuildPlan | null>(null);
  const [files, setFiles] = useState<SandpackFiles>({});

  const start = (prompt: string, sessionId: string) => {
    setStatus('streaming');
    const es = new EventSource(
      `${API_URL}/api/generate/stream?prompt=${encodeURIComponent(prompt)}&sessionId=${sessionId}`
    );

    es.onmessage = (e) => {
      const data = JSON.parse(e.data);
      switch (data.type) {
        case 'progress': setProgress(prev => [...prev, data.message]); break;
        case 'plan': setPlan(data.data); break;
        case 'file': setFiles(prev => ({ ...prev, [data.data.path]: { code: data.data.content } })); break;
        case 'complete': setStatus('complete'); es.close(); break;
        case 'error': setStatus('idle'); es.close(); break;
      }
    };
  };

  return { status, progress, plan, files, start };
}
```

---

### MODULE 6: Code Viewer & Preview
**Priority: HIGH**

#### What Exists
- File tree UI in ProjectDetails
- Code viewer placeholder
- Tab system

#### What Needs Building

**Dependencies to Add**
```json
{
  "@codesandbox/sandpack-react": "^2.x",
  "prismjs": "^1.x" // or monaco-editor
}
```

**Integration**
```tsx
// design-system-pro/components/workspace/PreviewPanel.tsx
import { Sandpack } from '@codesandbox/sandpack-react';

export function PreviewPanel({ files }: { files: SandpackFiles }) {
  return (
    <Sandpack
      template="vite-react-ts"
      files={files}
      theme="dark"
      options={{
        showNavigator: true,
        showTabs: true,
        editorHeight: '100%'
      }}
    />
  );
}
```

**Download as ZIP**
```typescript
// Use JSZip to package files
import JSZip from 'jszip';

async function downloadProject(files: SandpackFiles, projectName: string) {
  const zip = new JSZip();
  for (const [path, file] of Object.entries(files)) {
    zip.file(path.slice(1), file.code); // Remove leading /
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  saveAs(blob, `${projectName}.zip`);
}
```

---

### MODULE 7: AI Chat Interface
**Priority: HIGH**

#### What Exists
- Chat message components (TextMessage, QuestionMessage, etc.)
- Message input UI

#### What Needs Building

**Session Management**
```typescript
// Each project gets a unique session ID
const sessionId = `project-${projectId}`;

// Chat messages stored in DB
CREATE TABLE public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id),
  role TEXT, -- user, assistant
  content TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Streaming Chat**
- Use SSE for streaming responses
- Display tokens as they arrive
- Store final message in DB

---

### MODULE 8: Billing & Credits
**Priority: MEDIUM (Can launch with free tier only)

#### What Exists
- Pricing page UI with plan comparison

#### What Needs Building

**Backend**
```
conductor/
├── billing/
│   ├── stripe.ts            # Stripe client
│   ├── webhook.ts           # Stripe webhook handler
│   └── routes.ts            # Billing API routes
```

**Database Schema**
```sql
CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id),
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  plan TEXT, -- free, pro
  status TEXT, -- active, canceled, past_due
  current_period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id),
  action TEXT, -- generation
  credits_used INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Pricing Tiers**
| Tier | Price | Generations | Features |
|------|-------|-------------|----------|
| Free | $0 | 2 total | Basic generation |
| Pro | $29/mo | Unlimited | Full pipeline, priority |

---

### MODULE 9: Settings & Account
**Priority: MEDIUM**

#### What Exists
- Settings page UI
- Form layouts

#### What Needs Building
- Profile update API
- Password change via Supabase
- Figma connection toggle
- Theme persistence (localStorage)
- Account deletion flow

---

### MODULE 10: Version History
**Priority: MEDIUM**

#### Purpose
Allow users to see previous generations, compare versions, and rollback if needed.

#### What Exists (Backend)
- Each generation creates timestamped output directory (`output-quick-{timestamp}`)
- Build registry tracks completed flows/frames

#### What Needs Building

**Database Schema**
```sql
-- Extend generations table
ALTER TABLE public.generations ADD COLUMN version INTEGER DEFAULT 1;
ALTER TABLE public.generations ADD COLUMN parent_generation_id UUID REFERENCES public.generations(id);
ALTER TABLE public.generations ADD COLUMN diff_summary TEXT; -- AI-generated summary of changes

-- Version snapshots (lightweight - stores file hashes, not full content)
CREATE TABLE public.version_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  generation_id UUID REFERENCES public.generations(id),
  file_path TEXT,
  content_hash TEXT, -- SHA256 hash for change detection
  content TEXT, -- Full content for rollback
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**API Endpoints**
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/projects/:id/versions` | GET | List all versions |
| `/projects/:id/versions/:versionId` | GET | Get version details |
| `/projects/:id/versions/:versionId/files` | GET | Get files for version |
| `/projects/:id/versions/:versionId/diff` | GET | Compare with previous |
| `/projects/:id/versions/:versionId/restore` | POST | Restore to this version |

**Frontend Components**
```tsx
// Version history sidebar or modal
interface VersionHistoryProps {
  projectId: string;
  onSelectVersion: (version: Version) => void;
}

// Version diff viewer
interface DiffViewerProps {
  oldVersion: Version;
  newVersion: Version;
  filePath: string;
}
```

**Implementation Notes**
- Store full file content only for key files (components, pages)
- Use content hashes to detect which files actually changed
- AI-generated diff summaries: "Added forgot password link, changed button color to blue"
- Limit to last 10 versions per project (storage optimization)

---

### MODULE 11: GitHub Sync (One-Way Push)
**Priority: MEDIUM**

#### Purpose
Push generated code to a GitHub repository for version control and deployment.

#### What Needs Building

**Backend**
```
conductor/
├── github/
│   ├── oauth.ts             # GitHub OAuth (optional, for private repos)
│   ├── api.ts               # GitHub API wrapper (using Octokit)
│   └── routes.ts            # GitHub sync endpoints
```

**Database Schema**
```sql
ALTER TABLE public.projects ADD COLUMN github_repo TEXT;
ALTER TABLE public.projects ADD COLUMN github_branch TEXT DEFAULT 'main';
ALTER TABLE public.projects ADD COLUMN github_last_sync TIMESTAMPTZ;
ALTER TABLE public.projects ADD COLUMN github_token TEXT; -- encrypted PAT
```

**API Endpoints**
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/projects/:id/github/connect` | POST | Connect GitHub repo |
| `/projects/:id/github/push` | POST | Push current code to repo |
| `/projects/:id/github/status` | GET | Get sync status |
| `/projects/:id/github/disconnect` | POST | Remove GitHub connection |

**Implementation Flow**
```
1. User provides GitHub PAT + repo URL (or OAuth)
2. Backend validates access to repo
3. On "Push to GitHub" button:
   - Create branch (if new)
   - Commit all generated files
   - Push to remote
4. Return commit URL for user to view
```

**Frontend Components**
```tsx
// GitHub connection modal
<GitHubConnectModal
  onConnect={(repo, token) => connectGitHub(projectId, repo, token)}
/>

// Push button with status
<Button onClick={pushToGitHub}>
  {syncing ? <Spinner /> : <GitHubIcon />}
  Push to GitHub
</Button>
{lastSync && <span>Last sync: {formatDate(lastSync)}</span>}
```

**Security Considerations**
- Store GitHub PAT encrypted in database
- Use fine-grained PAT with only repo write access
- Option for OAuth flow (more secure, better UX)

---

### MODULE 12: Live Preview Deployment (Vercel)
**Priority: LOW (Nice to have)**

#### Purpose
Deploy generated project to Vercel for shareable live preview URL.

#### What Needs Building

**Backend**
```
conductor/
├── deploy/
│   ├── vercel.ts            # Vercel API integration
│   └── routes.ts            # Deploy endpoints
```

**Database Schema**
```sql
ALTER TABLE public.projects ADD COLUMN preview_url TEXT;
ALTER TABLE public.projects ADD COLUMN vercel_project_id TEXT;
ALTER TABLE public.projects ADD COLUMN vercel_deployment_id TEXT;
```

**API Endpoints**
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/projects/:id/deploy` | POST | Deploy to Vercel |
| `/projects/:id/deploy/status` | GET | Get deployment status |
| `/projects/:id/deploy/logs` | GET | Get deployment logs |

**Vercel Integration Options**

**Option A: Vercel API (Direct)**
```typescript
import { Vercel } from '@vercel/sdk';

async function deployToVercel(projectId: string, files: SandpackFiles) {
  const vercel = new Vercel({ token: process.env.VERCEL_TOKEN });

  // Create deployment
  const deployment = await vercel.deployments.create({
    name: `codeforge-${projectId}`,
    files: Object.entries(files).map(([path, file]) => ({
      file: path,
      data: file.code
    })),
    projectSettings: {
      framework: 'vite'
    }
  });

  return deployment.url; // e.g., codeforge-abc123.vercel.app
}
```

**Option B: GitHub → Vercel (Simpler)**
- Push to GitHub first (Module 11)
- Connect Vercel to GitHub repo
- Auto-deploy on push
- Less API complexity

**Frontend Components**
```tsx
// Deploy button
<Button onClick={deployToVercel}>
  <ExternalLink /> Open in New Tab
</Button>

// Preview URL display
{previewUrl && (
  <a href={previewUrl} target="_blank" rel="noopener">
    {previewUrl}
  </a>
)}
```

**Cost Considerations**
- Vercel free tier: 100 deployments/day
- For high usage, consider self-hosted preview (Docker)

---

### MODULE 13: Resume Logic
**Priority: HIGH (Already exists in backend)**

#### What Exists (Backend)
The orchestrator already has resume capability via `.build-registry-{fileKey}.json`:

```typescript
// conductor/orchestrator.ts (existing)
if (this.registry.completedFlows.includes(flowId)) {
    logger.info(`✨ Flow '${flow.name}' already complete.`);
    continue; // Skip already completed flows
}

if (this.registry.completedFrames.includes(frameId)) {
    console.log(`  ✓ Frame ${frameName} already built`);
    continue; // Skip already completed frames
}
```

**Build Registry Structure**
```json
{
  "fileKey": "abc123",
  "startedAt": "2024-01-15T10:00:00Z",
  "completedFlows": ["flow-1", "flow-2"],
  "completedFrames": ["frame-1", "frame-2", "frame-3"],
  "failedFrames": [],
  "bricks": ["Button", "Card", "Input"]
}
```

#### What Needs Building

**Frontend Resume UI**
```tsx
// Show resume option when incomplete build detected
{project.status === 'partial' && (
  <Card>
    <p>Build was interrupted. {completedFrames}/{totalFrames} frames complete.</p>
    <Button onClick={resumeBuild}>Resume Build</Button>
    <Button variant="ghost" onClick={restartBuild}>Start Fresh</Button>
  </Card>
)}
```

**API Endpoints**
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/projects/:id/status` | GET | Get build progress |
| `/projects/:id/resume` | POST | Resume interrupted build |
| `/projects/:id/restart` | POST | Clear registry, start fresh |

**Database Schema**
```sql
ALTER TABLE public.projects ADD COLUMN build_registry JSONB;
ALTER TABLE public.projects ADD COLUMN completed_frames INTEGER DEFAULT 0;
ALTER TABLE public.projects ADD COLUMN total_frames INTEGER;
```

---

### MODULE 14: Export & Download
**Priority: HIGH**

#### What Needs Building

**Backend**
```
conductor/
├── export/
│   └── routes.ts            # Export endpoints
```

**API Endpoints**
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/projects/:id/export/zip` | GET | Download as ZIP |
| `/projects/:id/export/file/:path` | GET | Download single file |
| `/projects/:id/export/clipboard` | POST | Copy file to clipboard |

**Implementation**
```typescript
// conductor/export/routes.ts
import archiver from 'archiver';

router.get('/projects/:id/export/zip', async (req, res) => {
  const project = await getProject(req.params.id);
  const files = project.sandpack_files;

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${project.name}.zip"`);

  const archive = archiver('zip', { zlib: { level: 9 } });
  archive.pipe(res);

  for (const [path, file] of Object.entries(files)) {
    archive.append(file.code, { name: path.slice(1) }); // Remove leading /
  }

  archive.finalize();
});
```

**Frontend Components**
```tsx
// Download button in toolbar
<DropdownMenu>
  <DropdownMenuTrigger>
    <Button><Download /> Export</Button>
  </DropdownMenuTrigger>
  <DropdownMenuContent>
    <DropdownMenuItem onClick={downloadZip}>
      <Archive /> Download ZIP
    </DropdownMenuItem>
    <DropdownMenuItem onClick={copyCurrentFile}>
      <Copy /> Copy File
    </DropdownMenuItem>
    <DropdownMenuItem onClick={pushToGitHub}>
      <GitHubIcon /> Push to GitHub
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

**Dependencies**
```json
{
  "archiver": "^6.0.0",
  "jszip": "^3.10.0"  // For frontend-only ZIP (alternative)
}
```

---

## Implementation Order

### Phase 1: Foundation (Week 1-2)
```
1. ✅ Backend SSE streaming (DONE)
2. ✅ Sandpack formatter (DONE)
3. ✅ Resume logic in orchestrator (DONE)
4. [ ] Supabase project setup
5. [ ] Auth integration (frontend + backend)
6. [ ] Database schema deployment
7. [ ] API client setup in frontend
```

### Phase 2: Core Features (Week 3-4)
```
1. [ ] Project CRUD operations
2. [ ] Generation with SSE streaming
3. [ ] Sandpack preview integration
4. [ ] Chat interface with session memory
5. [ ] Export/Download (ZIP) - MODULE 14
6. [ ] Resume UI for interrupted builds - MODULE 13
```

### Phase 3: Figma Integration (Week 5)
```
1. [ ] Figma PAT input (simpler path)
2. [ ] Frame fetching and caching
3. [ ] Full pipeline with Figma
4. [ ] Optional: OAuth flow
```

### Phase 4: Version Control (Week 6)
```
1. [ ] Version history storage - MODULE 10
2. [ ] Version comparison/diff view
3. [ ] GitHub sync (one-way push) - MODULE 11
4. [ ] GitHub PAT management
```

### Phase 5: Billing & Polish (Week 7)
```
1. [ ] Stripe checkout integration
2. [ ] Credit tracking
3. [ ] Usage limits enforcement
4. [ ] Theme toggle
5. [ ] Email notifications
```

### Phase 6: Deployment & Advanced (Week 8)
```
1. [ ] Vercel deployment (frontend)
2. [ ] Railway deployment (backend)
3. [ ] Environment variables
4. [ ] Domain setup
5. [ ] SSL certificates
6. [ ] Monitoring (Sentry)
7. [ ] Optional: Live preview deployment - MODULE 12
```

---

## Environment Variables

### Frontend (.env)
```
VITE_API_URL=https://api.yourapp.com
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=xxx
```

### Backend (.env)
```
# Server
PORT=3001
NODE_ENV=production

# Supabase
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_KEY=xxx

# AI
GOOGLE_API_KEY=xxx

# Figma
FIGMA_API_KEY=xxx

# Stripe
STRIPE_SECRET_KEY=xxx
STRIPE_WEBHOOK_SECRET=xxx

# GitHub (for sync feature)
GITHUB_APP_ID=xxx           # Optional: for GitHub App auth
GITHUB_APP_PRIVATE_KEY=xxx  # Optional: for GitHub App auth

# Vercel (for live preview deployment)
VERCEL_TOKEN=xxx            # Optional: for deploy feature
VERCEL_TEAM_ID=xxx          # Optional: for team deployments

# CORS
CORS_ORIGIN=https://yourapp.com
```

---

## File Structure After Integration

```
universal-conductor/
├── conductor/
│   ├── api.ts               # ✅ Main API
│   ├── server.ts            # ✅ Express server
│   ├── stream-endpoint.ts   # ✅ SSE streaming
│   ├── unified-pipeline.ts  # ✅ Pipeline orchestration
│   ├── quick-builder.ts     # ✅ Quick generation
│   ├── orchestrator.ts      # ✅ Full pipeline with resume logic
│   ├── router.ts            # ✅ AI routing
│   ├── auth/                # 🆕 Authentication
│   │   ├── supabase.ts
│   │   ├── middleware.ts
│   │   └── routes.ts
│   ├── billing/             # 🆕 Stripe billing
│   │   ├── stripe.ts
│   │   ├── webhook.ts
│   │   └── routes.ts
│   ├── figma/               # 🆕 Figma integration
│   │   ├── api.ts
│   │   └── routes.ts
│   ├── projects/            # 🆕 Project management
│   │   ├── service.ts
│   │   └── routes.ts
│   ├── versions/            # 🆕 Version history (Module 10)
│   │   ├── service.ts
│   │   └── routes.ts
│   ├── github/              # 🆕 GitHub sync (Module 11)
│   │   ├── api.ts
│   │   └── routes.ts
│   ├── deploy/              # 🆕 Live preview (Module 12)
│   │   ├── vercel.ts
│   │   └── routes.ts
│   └── export/              # 🆕 Export/Download (Module 14)
│       └── routes.ts
├── design-system-pro/       # Frontend
│   ├── lib/
│   │   ├── supabase.ts      # 🆕 Supabase client
│   │   └── api.ts           # 🆕 API client
│   ├── hooks/
│   │   ├── useGenerateStream.ts  # 🆕 SSE hook
│   │   └── useProjects.ts        # 🆕 Projects hook
│   ├── context/
│   │   └── AuthContext.tsx  # 🔄 Update with Supabase
│   └── ...existing components
├── engine/
│   └── agent.ts             # ✅ AI agent
└── package.json
```

---

## Next Steps

**Immediate Actions:**
1. Set up Supabase project and create database schema
2. Install Supabase dependencies in both frontend and backend
3. Implement auth flow (this unblocks everything else)
4. Create API client in frontend with auth headers
5. Connect generation endpoint to frontend

**Questions to Resolve:**
1. Do you have a Supabase project already, or should we create one?
2. Do you have Stripe account set up?
3. What's the production domain for CORS?
4. Should we start with PAT-based Figma (faster) or OAuth (better UX)?

---

## Complete Module Summary

| # | Module | Priority | Backend | Frontend | Status |
|---|--------|----------|---------|----------|--------|
| 1 | Auth & User Management | CRITICAL | Supabase Auth | AuthContext update | 🔴 Not Started |
| 2 | Figma Integration | HIGH | API wrapper | FigmaImportModal | 🔴 Not Started |
| 3 | Project Management | HIGH | CRUD API | Dashboard | 🔴 Not Started |
| 4 | AI Plan Generation | HIGH | ✅ Router exists | Plan display | 🟡 Backend Done |
| 5 | Code Generation | CRITICAL | ✅ Pipeline exists | SSE hook | 🟡 Backend Done |
| 6 | Code Viewer & Preview | HIGH | ✅ Sandpack format | Add Sandpack | 🟡 Backend Done |
| 7 | AI Chat Interface | HIGH | ✅ Session memory | Chat integration | 🟡 Backend Done |
| 8 | Billing & Credits | MEDIUM | Stripe setup | Pricing flow | 🔴 Not Started |
| 9 | Settings & Account | MEDIUM | Profile API | Settings page | 🔴 Not Started |
| 10 | Version History | MEDIUM | Version storage | Diff view | 🔴 Not Started |
| 11 | GitHub Sync | MEDIUM | GitHub API | Push button | 🔴 Not Started |
| 12 | Live Preview (Vercel) | LOW | Vercel API | Deploy button | 🔴 Not Started |
| 13 | Resume Logic | HIGH | ✅ Build registry | Resume UI | 🟡 Backend Done |
| 14 | Export & Download | HIGH | ZIP endpoint | Download button | 🔴 Not Started |

**Legend:**
- 🔴 Not Started
- 🟡 Partially Complete (Backend or Frontend done)
- 🟢 Complete

---

## Deployment Checklist

### Before Launch
- [ ] All environment variables configured
- [ ] Database migrations run
- [ ] Stripe webhooks configured
- [ ] CORS origins set
- [ ] Rate limiting enabled
- [ ] Error tracking (Sentry) connected
- [ ] SSL certificates active
- [ ] Domain DNS configured

### Post-Launch
- [ ] Monitor error rates
- [ ] Track generation success rate
- [ ] User feedback collection
- [ ] Performance optimization
- [ ] Scale based on usage

Let me know which module you want to start implementing first!
