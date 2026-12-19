import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { Character, Message, Memory, User, AppSettings } from './types.js';
import { v4 as uuidv4 } from 'uuid';
import { getSupabase } from './supabase.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isVercel = Boolean(process.env.VERCEL);
const DATA_DIR = isVercel ? path.join('/tmp', 'data') : path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

interface DatabaseSchema {
  users: User[];
  characters: Character[];
  messages: Message[];
  memories: Memory[];
  settings: AppSettings;
  userSettings?: Record<string, AppSettings>;
}

const DEFAULT_SETTINGS: AppSettings = {
  apiKey: '',
  apiProvider: 'gemini',
  model: 'gemini-3.5-flash-lite',
  soundEnabled: true,
  theme: 'dark',
  proactiveMessages: true,
  realisticDelays: true,
};


class Database {
  private cache: DatabaseSchema | null = null;
  private writeLock: Promise<void> = Promise.resolve();

  private async ensureInitialized(): Promise<DatabaseSchema> {
    if (this.cache) return this.cache;

    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      const data = await fs.readFile(DB_FILE, 'utf-8');
      this.cache = JSON.parse(data);
      let needsSave = false;

      // Upgrade existing characters if any new fields (nationality, handle, skin tone) are missing
      if (this.cache && Array.isArray(this.cache.characters)) {
        for (const char of this.cache.characters) {
          if (!char.handle) {
            char.handle = char.name.toLowerCase().replace(/[^a-z0-9]/g, '_');
            needsSave = true;
          }
          if (!char.appearance.nationality) {
            char.appearance.nationality = 'Not specified';
            char.appearance.skinTone = 'Natural';
            char.appearance.skinToneHex = '#d8a878';
            needsSave = true;
          }
        }
      }

      if (this.cache && this.cache.settings.realisticDelays === undefined) {
        this.cache.settings.realisticDelays = true;
        needsSave = true;
      }
      if (needsSave) {
        await this.save();
      }
      return this.cache!;
    } catch {
      // Initialize with clean empty database (no pre-existing seed data)
      const initialDb: DatabaseSchema = {
        users: [],
        characters: [],
        messages: [],
        memories: [],
        settings: DEFAULT_SETTINGS
      };

      try {
        await fs.mkdir(DATA_DIR, { recursive: true });
        await fs.writeFile(DB_FILE, JSON.stringify(initialDb, null, 2), 'utf-8');
      } catch (writeErr: any) {
        console.warn('[Database] Could not write seed to disk, using in-memory cache:', writeErr?.message);
      }
      this.cache = initialDb;
      return this.cache;
    }
  }

  private async save(): Promise<void> {
    if (!this.cache) return;
    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      const tempFile = `${DB_FILE}.tmp.${Date.now()}`;
      await fs.writeFile(tempFile, JSON.stringify(this.cache, null, 2), 'utf-8');
      try {
        await fs.rename(tempFile, DB_FILE);
      } catch {
        await fs.writeFile(DB_FILE, JSON.stringify(this.cache, null, 2), 'utf-8');
        await fs.unlink(tempFile).catch(() => {});
      }
    } catch (err: any) {
      console.warn('[Database] Filesystem write failed, keeping in-memory cache:', err?.message);
    }
  }

  // --- Characters ---
  async getCharacters(userId: string = 'user-default'): Promise<Character[]> {
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from('characters').select('*').eq('user_id', userId).order('created_at', { ascending: true });
      if (!error && data) return data as Character[];
      console.warn('[Supabase] getCharacters failed:', error?.message);
    }
    const db = await this.ensureInitialized();
    return db.characters.filter(c => c.user_id === userId);
  }

  async getCharacterById(id: string): Promise<Character | null> {
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from('characters').select('*').eq('id', id).maybeSingle();
      if (!error) return (data as Character) || null;
      console.warn('[Supabase] getCharacterById failed:', error?.message);
    }
    const db = await this.ensureInitialized();
    return db.characters.find(c => c.id === id) || null;
  }

  async createCharacter(characterData: Omit<Character, 'id' | 'created_at' | 'updated_at'>): Promise<Character> {
    const now = new Date().toISOString();
    const newChar: Character = {
      ...characterData,
      id: `char-${uuidv4().slice(0, 8)}`,
      created_at: now,
      updated_at: now
    };
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from('characters').insert(newChar).select('*').single();
      if (!error && data) return data as Character;
      console.warn('[Supabase] createCharacter failed:', error?.message);
    }
    const db = await this.ensureInitialized();
    db.characters.push(newChar);
    await this.save();
    return newChar;
  }

  async updateCharacter(id: string, updates: Partial<Character>): Promise<Character | null> {
    const updated_at = new Date().toISOString();
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from('characters').update({ ...updates, updated_at }).eq('id', id).select('*').maybeSingle();
      if (!error) return (data as Character) || null;
      console.warn('[Supabase] updateCharacter failed:', error?.message);
    }
    const db = await this.ensureInitialized();
    const index = db.characters.findIndex(c => c.id === id);
    if (index === -1) return null;

    db.characters[index] = {
      ...db.characters[index],
      ...updates,
      updated_at
    };
    await this.save();
    return db.characters[index];
  }

  async deleteCharacter(id: string): Promise<boolean> {
    const sb = getSupabase();
    if (sb) {
      const { error } = await sb.from('characters').delete().eq('id', id);
      if (!error) return true;
      console.warn('[Supabase] deleteCharacter failed:', error?.message);
    }
    const db = await this.ensureInitialized();
    const prevLen = db.characters.length;
    db.characters = db.characters.filter(c => c.id !== id);
    // Also remove associated messages and memories
    db.messages = db.messages.filter(m => m.character_id !== id);
    db.memories = db.memories.filter(mem => mem.character_id !== id);
    await this.save();
    return db.characters.length < prevLen;
  }

  async upsertCharacter(char: Character): Promise<Character> {
    const now = new Date().toISOString();
    const hydrated: Character = {
      ...char,
      user_id: char.user_id || 'user-default',
      created_at: char.created_at || now,
      updated_at: now
    };
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from('characters').upsert(hydrated, { onConflict: 'id' }).select('*').single();
      if (!error && data) return data as Character;
      console.warn('[Supabase] upsertCharacter failed:', error?.message);
    }
    const db = await this.ensureInitialized();
    const idx = db.characters.findIndex(c => c.id === char.id);
    if (idx !== -1) {
      db.characters[idx] = { ...db.characters[idx], ...char, updated_at: now };
      await this.save();
      return db.characters[idx];
    }
    db.characters.push(hydrated);
    await this.save();
    return hydrated;
  }

  // --- Messages ---
  async getMessages(characterId: string, limit: number = 100): Promise<Message[]> {
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb
        .from('messages')
        .select('*')
        .eq('character_id', characterId)
        .order('timestamp', { ascending: true })
        .limit(limit);
      if (!error && data) return data as Message[];
      console.warn('[Supabase] getMessages failed:', error?.message);
    }
    const db = await this.ensureInitialized();
    const msgs = db.messages.filter(m => m.character_id === characterId);
    return msgs.slice(-limit);
  }

  async addMessage(msg: Omit<Message, 'id' | 'timestamp'> & { timestamp?: string }): Promise<Message> {
    const newMsg: Message = {
      ...msg,
      id: `msg-${uuidv4()}`,
      timestamp: msg.timestamp || new Date().toISOString()
    };
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from('messages').insert(newMsg).select('*').single();
      if (!error && data) return data as Message;
      console.warn('[Supabase] addMessage failed:', error?.message);
    }
    const db = await this.ensureInitialized();
    db.messages.push(newMsg);
    await this.save();
    return newMsg;
  }

  async clearMessages(characterId: string): Promise<void> {
    const sb = getSupabase();
    if (sb) {
      const { error } = await sb.from('messages').delete().eq('character_id', characterId);
      if (!error) return;
      console.warn('[Supabase] clearMessages failed:', error?.message);
    }
    const db = await this.ensureInitialized();
    db.messages = db.messages.filter(m => m.character_id !== characterId);
    await this.save();
  }

  async toggleMessageLike(messageId: string): Promise<Message | null> {
    const sb = getSupabase();
    if (sb) {
      const { data: existing } = await sb.from('messages').select('liked').eq('id', messageId).maybeSingle();
      if (!existing) return null;
      const { data, error } = await sb.from('messages').update({ liked: !existing.liked }).eq('id', messageId).select('*').single();
      if (!error && data) return data as Message;
      console.warn('[Supabase] toggleMessageLike failed:', error?.message);
    }
    const db = await this.ensureInitialized();
    const msg = db.messages.find(m => m.id === messageId);
    if (!msg) return null;
    msg.liked = !msg.liked;
    await this.save();
    return msg;
  }

  async updateMessageStatus(messageId: string, status: 'sent' | 'delivered' | 'read' | 'seen'): Promise<void> {
    const sb = getSupabase();
    if (sb) {
      const { error } = await sb.from('messages').update({ status }).eq('id', messageId);
      if (!error) return;
      console.warn('[Supabase] updateMessageStatus failed:', error?.message);
    }
    const db = await this.ensureInitialized();
    const msg = db.messages.find(m => m.id === messageId);
    if (msg) {
      msg.status = status;
      await this.save();
    }
  }

  // --- Memories ---
  async getMemories(characterId: string): Promise<Memory[]> {
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from('memories').select('*').eq('character_id', characterId).order('created_at', { ascending: true });
      if (!error && data) return data as Memory[];
      console.warn('[Supabase] getMemories failed:', error?.message);
    }
    const db = await this.ensureInitialized();
    return db.memories.filter(m => m.character_id === characterId);
  }

  async addMemory(memory: Omit<Memory, 'id' | 'created_at' | 'updated_at'>): Promise<Memory> {
    const now = new Date().toISOString();
    const newMem: Memory = {
      ...memory,
      id: `mem-${uuidv4().slice(0, 8)}`,
      created_at: now,
      updated_at: now
    };
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from('memories').insert(newMem).select('*').single();
      if (!error && data) return data as Memory;
      console.warn('[Supabase] addMemory failed:', error?.message);
    }
    const db = await this.ensureInitialized();
    db.memories.push(newMem);
    await this.save();
    return newMem;
  }

  async updateMemory(memoryId: string, updates: Partial<Memory>): Promise<Memory | null> {
    const updated_at = new Date().toISOString();
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from('memories').update({ ...updates, updated_at }).eq('id', memoryId).select('*').maybeSingle();
      if (!error) return (data as Memory) || null;
      console.warn('[Supabase] updateMemory failed:', error?.message);
    }
    const db = await this.ensureInitialized();
    const index = db.memories.findIndex(m => m.id === memoryId);
    if (index === -1) return null;

    db.memories[index] = {
      ...db.memories[index],
      ...updates,
      updated_at
    };
    await this.save();
    return db.memories[index];
  }

  async deleteMemory(memoryId: string): Promise<boolean> {
    const sb = getSupabase();
    if (sb) {
      const { error } = await sb.from('memories').delete().eq('id', memoryId);
      if (!error) return true;
      console.warn('[Supabase] deleteMemory failed:', error?.message);
    }
    const db = await this.ensureInitialized();
    const prevLen = db.memories.length;
    db.memories = db.memories.filter(m => m.id !== memoryId);
    await this.save();
    return db.memories.length < prevLen;
  }

  // --- Users & Auth ---
  async getUserByEmail(email: string): Promise<User | undefined> {
    const normalized = email.trim().toLowerCase();
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from('users').select('*').ilike('email', normalized).maybeSingle();
      if (!error) return (data as User) || undefined;
      console.warn('[Supabase] getUserByEmail failed:', error?.message);
    }
    const db = await this.ensureInitialized();
    return db.users.find(u => u.email.toLowerCase() === normalized);
  }

  async getUserById(id: string): Promise<User | undefined> {
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from('users').select('*').eq('id', id).maybeSingle();
      if (!error) return (data as User) || undefined;
      console.warn('[Supabase] getUserById failed:', error?.message);
    }
    const db = await this.ensureInitialized();
    return db.users.find(u => u.id === id);
  }

  async createUser(user: Omit<User, 'id' | 'created_at'>): Promise<User> {
    const newUser: User = {
      ...user,
      id: `user-${uuidv4()}`,
      created_at: new Date().toISOString()
    };
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from('users').insert(newUser).select('*').single();
      if (!error && data) return data as User;
      console.warn('[Supabase] createUser failed:', error?.message);
    }
    const db = await this.ensureInitialized();
    db.users.push(newUser);
    await this.save();
    return newUser;
  }

  // --- Settings (Per-User Isolated) ---
  async getSettings(userId?: string): Promise<AppSettings> {
    const sb = getSupabase();
    if (sb && userId && userId !== 'user-default') {
      const { data, error } = await sb.from('user_settings').select('*').eq('user_id', userId).maybeSingle();
      if (!error && data) {
        return {
          apiKey: data.api_key || process.env.GEMINI_API_KEY || '',
          apiProvider: (data.api_provider || 'gemini') as AppSettings['apiProvider'],
          model: data.model || DEFAULT_SETTINGS.model,
          soundEnabled: data.sound_enabled ?? true,
          theme: (data.theme || 'dark') as AppSettings['theme'],
          proactiveMessages: data.proactive_messages ?? true,
          realisticDelays: data.realistic_delays ?? true
        };
      }
      if (!error) {
        return {
          ...DEFAULT_SETTINGS,
          apiKey: process.env.GEMINI_API_KEY || ''
        };
      }
      console.warn('[Supabase] getSettings failed:', error?.message);
    }
    const db = await this.ensureInitialized();
    const userScoped = userId && db.userSettings?.[userId] ? db.userSettings[userId] : db.settings;
    return {
      ...DEFAULT_SETTINGS,
      ...userScoped,
      apiKey: userScoped.apiKey || process.env.GEMINI_API_KEY || ''
    };
  }

  async updateSettings(settings: Partial<AppSettings>, userId?: string): Promise<AppSettings> {
    const sb = getSupabase();
    if (sb && userId && userId !== 'user-default') {
      const current = await this.getSettings(userId);
      const merged: AppSettings = { ...current, ...settings };
      const row = {
        user_id: userId,
        api_key: settings.apiKey !== undefined ? settings.apiKey : (merged.apiKey === process.env.GEMINI_API_KEY ? '' : merged.apiKey),
        api_provider: merged.apiProvider,
        model: merged.model,
        sound_enabled: merged.soundEnabled,
        theme: merged.theme,
        proactive_messages: merged.proactiveMessages,
        realistic_delays: merged.realisticDelays,
        updated_at: new Date().toISOString()
      };
      const { error } = await sb.from('user_settings').upsert(row, { onConflict: 'user_id' });
      if (!error) {
        return {
          ...merged,
          apiKey: merged.apiKey || process.env.GEMINI_API_KEY || ''
        };
      }
      console.warn('[Supabase] updateSettings failed:', error?.message);
    }
    const db = await this.ensureInitialized();
    if (userId && userId !== 'user-default') {
      if (!db.userSettings) db.userSettings = {};
      const current = db.userSettings[userId] || { ...DEFAULT_SETTINGS, ...db.settings, apiKey: '' };
      db.userSettings[userId] = { ...current, ...settings };
      await this.save();
      return {
        ...db.userSettings[userId],
        apiKey: db.userSettings[userId].apiKey || process.env.GEMINI_API_KEY || ''
      };
    }
    db.settings = { ...db.settings, ...settings };
    await this.save();
    return {
      ...db.settings,
      apiKey: db.settings.apiKey || process.env.GEMINI_API_KEY || ''
    };
  }

  // --- Relationship Progression ---
  async recordConversationXP(characterId: string, addedXP: number = 25): Promise<{ level: number; title: string; xp: number; leveledUp: boolean }> {
    const char = await this.getCharacterById(characterId);
    if (!char) return { level: 1, title: 'Acquaintance', xp: 0, leveledUp: false };

    const oldLevel = char.relationship_level || 1;
    const newXP = (char.xp || 0) + addedXP;

    let newLevel = 1;
    let newTitle = 'Acquaintance';

    if (newXP >= 1000) {
      newLevel = 5;
      newTitle = 'Soulmates';
    } else if (newXP >= 500) {
      newLevel = 4;
      newTitle = 'Romantic Dating';
    } else if (newXP >= 250) {
      newLevel = 3;
      newTitle = 'Close Bond';
    } else if (newXP >= 100) {
      newLevel = 2;
      newTitle = 'Getting Familiar';
    }

    const leveledUp = newLevel > oldLevel;
    await this.updateCharacter(characterId, {
      xp: newXP,
      relationship_level: newLevel,
      relationship_title: newTitle
    });

    return {
      level: newLevel,
      title: newTitle,
      xp: newXP,
      leveledUp
    };
  }
}

export const db = new Database();
