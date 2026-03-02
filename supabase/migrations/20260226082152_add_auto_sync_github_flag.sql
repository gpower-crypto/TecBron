-- Add auto_sync_github flag to projects table
-- This controls whether projects should automatically push to GitHub after each generation

ALTER TABLE projects
ADD COLUMN IF NOT EXISTS auto_sync_github BOOLEAN DEFAULT FALSE;

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_projects_auto_sync ON projects(auto_sync_github) WHERE auto_sync_github = TRUE;

-- Comment
COMMENT ON COLUMN projects.auto_sync_github IS 'Whether to automatically push generated code to GitHub after each successful generation. Only enabled after user manually syncs for the first time.';
