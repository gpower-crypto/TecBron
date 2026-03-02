-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.agent_sessions (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  project_id uuid NOT NULL,
  session_id text NOT NULL UNIQUE,
  messages jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT agent_sessions_pkey PRIMARY KEY (id),
  CONSTRAINT agent_sessions_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id)
);
CREATE TABLE public.chat_messages (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  project_id uuid NOT NULL,
  role text NOT NULL CHECK (role = ANY (ARRAY['user'::text, 'assistant'::text])),
  content text NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT chat_messages_pkey PRIMARY KEY (id),
  CONSTRAINT chat_messages_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id)
);
CREATE TABLE public.figma_cache (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  project_id uuid NOT NULL,
  file_key text NOT NULL,
  cache_type text NOT NULL CHECK (cache_type = ANY (ARRAY['skeleton'::text, 'frame'::text, 'styles'::text, 'framelist'::text])),
  node_id text,
  data jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  expires_at timestamp with time zone NOT NULL DEFAULT (now() + '24:00:00'::interval),
  CONSTRAINT figma_cache_pkey PRIMARY KEY (id),
  CONSTRAINT figma_cache_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id)
);
CREATE TABLE public.generation_logs (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  project_id uuid NOT NULL,
  session_id text NOT NULL,
  generation_id uuid,
  level text NOT NULL CHECK (level = ANY (ARRAY['INFO'::text, 'THOUGHT'::text, 'ACTION'::text, 'ERROR'::text, 'SUCCESS'::text])),
  message text NOT NULL,
  data jsonb,
  created_at timestamp with time zone DEFAULT now(),
  expires_at timestamp with time zone DEFAULT (now() + '30 days'::interval),
  CONSTRAINT generation_logs_pkey PRIMARY KEY (id),
  CONSTRAINT generation_logs_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id),
  CONSTRAINT generation_logs_generation_id_fkey FOREIGN KEY (generation_id) REFERENCES public.generations(id)
);
CREATE TABLE public.generations (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  project_id uuid NOT NULL,
  prompt text,
  pipeline text CHECK (pipeline = ANY (ARRAY['quick'::text, 'full'::text])),
  status text DEFAULT 'pending'::text CHECK (status = ANY (ARRAY['pending'::text, 'running'::text, 'complete'::text, 'failed'::text])),
  files_created jsonb,
  sandpack_files jsonb,
  duration_ms integer,
  version integer DEFAULT 1,
  parent_generation_id uuid,
  diff_summary text,
  created_at timestamp with time zone DEFAULT now(),
  plan_data jsonb,
  file_actions jsonb,
  build_steps jsonb,
  journey jsonb,
  CONSTRAINT generations_pkey PRIMARY KEY (id),
  CONSTRAINT generations_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id),
  CONSTRAINT generations_parent_generation_id_fkey FOREIGN KEY (parent_generation_id) REFERENCES public.generations(id)
);
CREATE TABLE public.profiles (
  id uuid NOT NULL,
  email text NOT NULL,
  name text,
  avatar_url text,
  figma_connected boolean DEFAULT false,
  figma_token text,
  subscription_tier text DEFAULT 'free'::text CHECK (subscription_tier = ANY (ARRAY['free'::text, 'pro'::text])),
  credits_remaining integer DEFAULT 2,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  github_token text,
  github_username text,
  CONSTRAINT profiles_pkey PRIMARY KEY (id),
  CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id)
);
CREATE TABLE public.projects (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  description text,
  figma_file_key text,
  figma_frames jsonb,
  status text DEFAULT 'idle'::text CHECK (status = ANY (ARRAY['idle'::text, 'generating'::text, 'complete'::text, 'failed'::text, 'partial'::text])),
  output_dir text,
  build_registry jsonb,
  completed_frames integer DEFAULT 0,
  total_frames integer,
  github_repo text,
  github_branch text DEFAULT 'main'::text,
  github_last_sync timestamp with time zone,
  github_token text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT projects_pkey PRIMARY KEY (id),
  CONSTRAINT projects_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.subscriptions (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL,
  stripe_customer_id text,
  stripe_subscription_id text,
  plan text DEFAULT 'free'::text CHECK (plan = ANY (ARRAY['free'::text, 'pro'::text])),
  status text DEFAULT 'inactive'::text CHECK (status = ANY (ARRAY['active'::text, 'canceled'::text, 'past_due'::text, 'inactive'::text])),
  current_period_end timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT subscriptions_pkey PRIMARY KEY (id),
  CONSTRAINT subscriptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.usage (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL,
  action text NOT NULL CHECK (action = ANY (ARRAY['generation'::text, 'chat'::text, 'export'::text])),
  credits_used integer DEFAULT 1,
  metadata jsonb,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT usage_pkey PRIMARY KEY (id),
  CONSTRAINT usage_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.version_snapshots (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  generation_id uuid NOT NULL,
  file_path text NOT NULL,
  content_hash text NOT NULL,
  content text NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT version_snapshots_pkey PRIMARY KEY (id),
  CONSTRAINT version_snapshots_generation_id_fkey FOREIGN KEY (generation_id) REFERENCES public.generations(id)
);