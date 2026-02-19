# Figma OAuth Setup Guide

## Quick Setup Steps

1. **Environment Variables** (`.env`):
```env
FIGMA_CLIENT_ID=your_client_id
FIGMA_CLIENT_SECRET=your_client_secret
FIGMA_REDIRECT_URI=http://localhost:3001/api/auth/figma/callback
FRONTEND_URL=http://localhost:3000
CORS_ORIGIN=http://localhost:3000
```

2. **Start Development Server**:
```bash
npm run dev
```

3. **Test OAuth Flow**:
   - Click "Connect Figma" in Settings or Import modal
   - Authorize in new tab
   - Verify redirect to `/settings?figma_connected=success`
   - Confirm token saved and connection status updates

---

## Common Errors & Solutions

### 1. "Cannot GET /api/auth/figma/login"
**Cause**: Server not restarted after route changes
**Solution**: Restart dev server with `npm run dev`
**Prevention**: Use nodemon (already configured in `package.json`)

### 2. "Missing or invalid authorization header"
**Cause**: Direct GET route can't access session cookies in popup/tab
**Solution**: Use two-step OAuth:
```typescript
// 1. POST to get OAuth URL (authenticated)
const response = await fetch('/api/auth/figma/init-oauth', {
  method: 'POST',
  headers: { Authorization: `Bearer ${session.access_token}` }
});
const { authUrl } = await response.json();

// 2. Open URL in new tab
window.open(authUrl, '_blank');
```

### 3. CORS Policy Blocking
**Error**: `Access-Control-Allow-Origin header has a value 'http://localhost:5173'`
**Cause**: CORS_ORIGIN doesn't match frontend port
**Solution**:
- Check actual frontend port (not assumed default)
- Update `.env` CORS_ORIGIN to match
- Restart server to apply changes

### 4. "ERR_CONNECTION_REFUSED" on OAuth Callback
**Error**: Redirect to `http://localhost:5173/settings?figma_connected=success` fails
**Cause**: FRONTEND_URL points to wrong port
**Solution**: Update `.env` FRONTEND_URL to match your frontend's actual port

### 5. Port Mismatches (Most Common)
**Issue**: Frontend runs on port 3000 but config uses 5173
**Check**:
```bash
# Verify frontend port in browser address bar
# Update both in .env:
FRONTEND_URL=http://localhost:3000
CORS_ORIGIN=http://localhost:3000
```

---

## Architecture Notes

### OAuth Flow
```
User clicks "Connect Figma"
    ↓
POST /api/auth/figma/init-oauth (with auth header)
    ↓
Backend returns OAuth URL with state parameter
    ↓
Frontend opens URL in new tab (window.open)
    ↓
User authorizes on Figma
    ↓
Figma redirects to /api/auth/figma/callback
    ↓
Backend saves token to Supabase
    ↓
Redirect to FRONTEND_URL/settings?figma_connected=success
```

### Figma MCP Integration
- Uses ported Figma MCP modules (`context-layer/figma-modules/`)
- Two-phase fetching: breadth-first (shallow) → depth-first (targeted)
- Caching with 1-hour TTL in `cache/figma/`
- OAuth token stored in Supabase user metadata

### Key Files
- `conductor/auth/figma-routes.ts` - OAuth endpoints
- `conductor/auth/figma-api.ts` - Figma data fetching routes
- `conductor/auth/middleware.ts` - Auth middleware
- `context-layer/figma-modules/` - MCP modules (services, extractors)

---

## Verification Checklist

- [ ] Environment variables set correctly
- [ ] Server running on port 3001
- [ ] Frontend port matches FRONTEND_URL and CORS_ORIGIN
- [ ] "Connect Figma" opens new tab (not popup)
- [ ] OAuth redirects to correct frontend URL
- [ ] Token saved in Supabase (`figma_access_token` in user metadata)
- [ ] Connection status updates in UI
- [ ] Can fetch and display Figma frames
