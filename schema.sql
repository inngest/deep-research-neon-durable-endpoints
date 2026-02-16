-- DeepResearch Neon Database Schema
-- Run this against your Neon database to set up all tables

-- Phase 1: Research sessions and events
CREATE TABLE research_sessions (
  id TEXT PRIMARY KEY,                -- researchId (e.g. "RES-a1b2c3d4")
  topic TEXT NOT NULL,
  clarifications JSONB,
  status TEXT DEFAULT 'running',      -- running | complete | error
  report TEXT,
  sources_count INTEGER DEFAULT 0,
  learnings_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE research_events (
  id SERIAL PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES research_sessions(id),
  seq INTEGER NOT NULL,
  event_type TEXT NOT NULL,
  data JSONB NOT NULL,
  event_key TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  -- Unique constraint to deduplicate events across Inngest replays
  UNIQUE (session_id, event_key)
);
CREATE INDEX ON research_events (session_id, seq);

-- Phase 2: Semantic research memory (pgvector)
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE sources (
  id SERIAL PRIMARY KEY,
  session_id TEXT REFERENCES research_sessions(id),
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  content TEXT,
  published_date TEXT,
  favicon TEXT,
  embedding vector(1536),
  created_at TIMESTAMPTZ DEFAULT now(),
  -- Unique constraint for idempotent inserts (Inngest step retries)
  UNIQUE (session_id, url)
);

CREATE TABLE learnings (
  id SERIAL PRIMARY KEY,
  session_id TEXT REFERENCES research_sessions(id),
  insight TEXT NOT NULL,
  source_rationale TEXT,
  connection TEXT,
  embedding vector(1536),
  created_at TIMESTAMPTZ DEFAULT now(),
  -- Unique constraint for idempotent inserts (Inngest step retries)
  UNIQUE (session_id, insight)
);

CREATE INDEX ON sources USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
CREATE INDEX ON learnings USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
