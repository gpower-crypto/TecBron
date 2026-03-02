# Logging System Fixes

## ✅ Changes Made

### 1. **Logger now saves to database** ([logger.ts](conductor/utils/logger.ts))
   - Added `LogPersistenceService` integration
   - Added `logBuffer` to collect logs during generation
   - Added `projectId` parameter to constructor
   - Modified `log()` method to buffer logs for DB
   - Modified `cleanup()` method to:
     1. Save buffered logs to `generation_logs` table
     2. Then delete local log file

### 2. **Stream endpoint passes projectId** ([stream-endpoint.ts](conductor/stream-endpoint.ts))
   - Updated Logger constructor call to pass `projectIdForLogging`
   - Enables proper database persistence with project association

### 3. **Created log viewing script** ([scripts/view-logs.ts](scripts/view-logs.ts))
   - Query logs from database by sessionId or projectId
   - Filter by log level (INFO, ERROR, etc.)
   - Color-coded output for easy reading
   - Added `npm run view-logs` script to package.json

## 📖 Usage

### View logs for a session:
```bash
npm run view-logs <sessionId>
```

### View only errors:
```bash
npm run view-logs <sessionId> --level ERROR
```

### View all logs for a project:
```bash
npm run view-logs <projectId> --project
```

## 🗄️ Database Tables

### `generation_logs` table
Stores individual log entries with:
- `project_id` - links to projects table
- `session_id` - session identifier
- `level` - log level (INFO, THOUGHT, ACTION, ERROR, SUCCESS)
- `message` - log message
- `data` - optional JSON data
- `created_at` - timestamp
- `expires_at` - auto-deletes after 30 days

### `generations.journey` column
**⚠️ NOT YET IMPLEMENTED**
- The `JourneyTracker` class exists but is not integrated
- Should store structured turn-by-turn agent execution data
- Needs to be integrated into the agent execution flow

## 🔄 Flow

1. **During generation:**
   - Logger buffers all log entries in memory
   - Local log file written for immediate debugging (if not in production)

2. **After generation completes:**
   - `sessionLogger.cleanup()` is called
   - Buffered logs saved to `generation_logs` table in batch
   - Local log file deleted (data now in database)

3. **Viewing logs:**
   - Use `npm run view-logs <sessionId>` to query from database
   - Logs persist for 30 days before auto-deletion

## ⚠️ Known Issues

### Journey data not being saved
The `JourneyTracker` utility exists but is not currently integrated into the generation flow. To fix this:

1. Instantiate `JourneyTracker` in QuickBuilder and Orchestrator
2. Call `journeyTracker.trackTurn()` after each agent turn
3. Save `journeyTracker.getJourney()` to `generations.journey` column after completion

This would provide structured agent execution timelines for analysis and debugging.
