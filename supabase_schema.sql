-- Supabase / PostgreSQL Schema for OnlyHer AI Companion Platform

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    handle TEXT,
    avatar TEXT,
    bio TEXT,
    password_hash TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    preferences JSONB DEFAULT '{"theme": "dark", "sound_enabled": true, "proactive_enabled": true}'::jsonb
);

-- 2. Per-User Settings Table
CREATE TABLE IF NOT EXISTS user_settings (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    api_key TEXT DEFAULT '',
    api_provider VARCHAR(30) DEFAULT 'gemini',
    model VARCHAR(80) DEFAULT 'gemini-3.5-flash-lite',
    sound_enabled BOOLEAN DEFAULT TRUE,
    theme VARCHAR(10) DEFAULT 'dark',
    proactive_messages BOOLEAN DEFAULT TRUE,
    realistic_delays BOOLEAN DEFAULT TRUE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Characters Table
CREATE TABLE IF NOT EXISTS characters (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name VARCHAR(100) NOT NULL,
    handle VARCHAR(100),
    has_story BOOLEAN DEFAULT TRUE,
    age INTEGER CHECK (age >= 18),
    avatar TEXT NOT NULL,
    introduction TEXT,
    backstory TEXT,
    appearance JSONB NOT NULL,
    personality TEXT[] NOT NULL,
    behaviour_settings JSONB NOT NULL,
    communication_preferences JSONB NOT NULL,
    relationship_level INTEGER DEFAULT 1,
    relationship_title VARCHAR(50) DEFAULT 'Acquaintance',
    xp INTEGER DEFAULT 0,
    proactive_enabled BOOLEAN DEFAULT TRUE,
    is_online BOOLEAN DEFAULT TRUE,
    custom_status TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Messages Table
CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    character_id TEXT REFERENCES characters(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    sender VARCHAR(20) CHECK (sender IN ('user', 'girlfriend')),
    message TEXT NOT NULL,
    media_url TEXT,
    media_type VARCHAR(20),
    status VARCHAR(20) DEFAULT 'sent',
    liked BOOLEAN DEFAULT FALSE,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Memories Table
CREATE TABLE IF NOT EXISTS memories (
    id TEXT PRIMARY KEY,
    character_id TEXT REFERENCES characters(id) ON DELETE CASCADE,
    category VARCHAR(50) DEFAULT 'general',
    memory_content TEXT NOT NULL,
    importance INTEGER DEFAULT 3 CHECK (importance BETWEEN 1 AND 5),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for fast queries
CREATE INDEX IF NOT EXISTS idx_messages_char_time ON messages(character_id, timestamp ASC);
CREATE INDEX IF NOT EXISTS idx_characters_user ON characters(user_id);
CREATE INDEX IF NOT EXISTS idx_memories_char ON memories(character_id);
