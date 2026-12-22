// server/src/index.ts
import express from "express";
import http from "http";
import cors from "cors";
import dotenv from "dotenv";
import path2 from "path";
import { fileURLToPath as fileURLToPath2 } from "url";

// server/src/db.ts
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { v4 as uuidv4 } from "uuid";

// server/src/supabase.ts
import { createClient } from "@supabase/supabase-js";
var cachedClient = null;
var cachedKey = "";
var NoopWebSocket = class _NoopWebSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;
  readyState = _NoopWebSocket.CLOSED;
  addEventListener() {
  }
  removeEventListener() {
  }
  send() {
  }
  close() {
  }
};
function getSupabase() {
  const url = process.env.SUPABASE_URL?.trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY)?.trim();
  if (!url || !key) return null;
  const cacheId = `${url}::${key.slice(0, 12)}`;
  if (cachedClient && cachedKey === cacheId) {
    return cachedClient;
  }
  cachedClient = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    },
    realtime: {
      transport: typeof globalThis.WebSocket !== "undefined" ? globalThis.WebSocket : NoopWebSocket
    }
  });
  cachedKey = cacheId;
  return cachedClient;
}

// server/src/db.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var isVercel = Boolean(process.env.VERCEL);
var DATA_DIR = isVercel ? path.join("/tmp", "data") : path.join(__dirname, "..", "data");
var DB_FILE = path.join(DATA_DIR, "db.json");
var DEFAULT_SETTINGS = {
  apiKey: "",
  apiProvider: "gemini",
  model: "gemini-3.5-flash-lite",
  soundEnabled: true,
  theme: "dark",
  proactiveMessages: true,
  realisticDelays: true
};
var Database = class {
  cache = null;
  writeLock = Promise.resolve();
  async ensureInitialized() {
    if (this.cache) return this.cache;
    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      const data = await fs.readFile(DB_FILE, "utf-8");
      this.cache = JSON.parse(data);
      let needsSave = false;
      if (this.cache && Array.isArray(this.cache.characters)) {
        for (const char of this.cache.characters) {
          if (!char.handle) {
            char.handle = char.name.toLowerCase().replace(/[^a-z0-9]/g, "_");
            needsSave = true;
          }
          if (!char.appearance.nationality) {
            char.appearance.nationality = "Not specified";
            char.appearance.skinTone = "Natural";
            char.appearance.skinToneHex = "#d8a878";
            needsSave = true;
          }
        }
      }
      if (this.cache && this.cache.settings.realisticDelays === void 0) {
        this.cache.settings.realisticDelays = true;
        needsSave = true;
      }
      if (needsSave) {
        await this.save();
      }
      return this.cache;
    } catch {
      const initialDb = {
        users: [],
        characters: [],
        messages: [],
        memories: [],
        settings: DEFAULT_SETTINGS
      };
      try {
        await fs.mkdir(DATA_DIR, { recursive: true });
        await fs.writeFile(DB_FILE, JSON.stringify(initialDb, null, 2), "utf-8");
      } catch (writeErr) {
        console.warn("[Database] Could not write seed to disk, using in-memory cache:", writeErr?.message);
      }
      this.cache = initialDb;
      return this.cache;
    }
  }
  async save() {
    if (!this.cache) return;
    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      const tempFile = `${DB_FILE}.tmp.${Date.now()}`;
      await fs.writeFile(tempFile, JSON.stringify(this.cache, null, 2), "utf-8");
      try {
        await fs.rename(tempFile, DB_FILE);
      } catch {
        await fs.writeFile(DB_FILE, JSON.stringify(this.cache, null, 2), "utf-8");
        await fs.unlink(tempFile).catch(() => {
        });
      }
    } catch (err) {
      console.warn("[Database] Filesystem write failed, keeping in-memory cache:", err?.message);
    }
  }
  // --- Characters ---
  async getCharacters(userId = "user-default") {
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from("characters").select("*").eq("user_id", userId).order("created_at", { ascending: true });
      if (!error && data) return data;
      console.warn("[Supabase] getCharacters failed:", error?.message);
    }
    const db2 = await this.ensureInitialized();
    return db2.characters.filter((c) => c.user_id === userId);
  }
  async getCharacterById(id) {
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from("characters").select("*").eq("id", id).maybeSingle();
      if (!error) return data || null;
      console.warn("[Supabase] getCharacterById failed:", error?.message);
    }
    const db2 = await this.ensureInitialized();
    return db2.characters.find((c) => c.id === id) || null;
  }
  async createCharacter(characterData) {
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const newChar = {
      ...characterData,
      id: `char-${uuidv4().slice(0, 8)}`,
      created_at: now,
      updated_at: now
    };
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from("characters").insert(newChar).select("*").single();
      if (!error && data) return data;
      console.warn("[Supabase] createCharacter failed:", error?.message);
    }
    const db2 = await this.ensureInitialized();
    db2.characters.push(newChar);
    await this.save();
    return newChar;
  }
  async updateCharacter(id, updates) {
    const updated_at = (/* @__PURE__ */ new Date()).toISOString();
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from("characters").update({ ...updates, updated_at }).eq("id", id).select("*").maybeSingle();
      if (!error) return data || null;
      console.warn("[Supabase] updateCharacter failed:", error?.message);
    }
    const db2 = await this.ensureInitialized();
    const index = db2.characters.findIndex((c) => c.id === id);
    if (index === -1) return null;
    db2.characters[index] = {
      ...db2.characters[index],
      ...updates,
      updated_at
    };
    await this.save();
    return db2.characters[index];
  }
  async deleteCharacter(id) {
    const sb = getSupabase();
    if (sb) {
      const { error } = await sb.from("characters").delete().eq("id", id);
      if (!error) return true;
      console.warn("[Supabase] deleteCharacter failed:", error?.message);
    }
    const db2 = await this.ensureInitialized();
    const prevLen = db2.characters.length;
    db2.characters = db2.characters.filter((c) => c.id !== id);
    db2.messages = db2.messages.filter((m) => m.character_id !== id);
    db2.memories = db2.memories.filter((mem) => mem.character_id !== id);
    await this.save();
    return db2.characters.length < prevLen;
  }
  async upsertCharacter(char) {
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const hydrated = {
      ...char,
      user_id: char.user_id || "user-default",
      created_at: char.created_at || now,
      updated_at: now
    };
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from("characters").upsert(hydrated, { onConflict: "id" }).select("*").single();
      if (!error && data) return data;
      console.warn("[Supabase] upsertCharacter failed:", error?.message);
    }
    const db2 = await this.ensureInitialized();
    const idx = db2.characters.findIndex((c) => c.id === char.id);
    if (idx !== -1) {
      db2.characters[idx] = { ...db2.characters[idx], ...char, updated_at: now };
      await this.save();
      return db2.characters[idx];
    }
    db2.characters.push(hydrated);
    await this.save();
    return hydrated;
  }
  // --- Messages ---
  async getMessages(characterId, limit = 100) {
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from("messages").select("*").eq("character_id", characterId).order("timestamp", { ascending: true }).limit(limit);
      if (!error && data) return data;
      console.warn("[Supabase] getMessages failed:", error?.message);
    }
    const db2 = await this.ensureInitialized();
    const msgs = db2.messages.filter((m) => m.character_id === characterId);
    return msgs.slice(-limit);
  }
  async addMessage(msg) {
    const newMsg = {
      ...msg,
      id: `msg-${uuidv4()}`,
      timestamp: msg.timestamp || (/* @__PURE__ */ new Date()).toISOString()
    };
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from("messages").insert(newMsg).select("*").single();
      if (!error && data) return data;
      console.warn("[Supabase] addMessage failed:", error?.message);
    }
    const db2 = await this.ensureInitialized();
    db2.messages.push(newMsg);
    await this.save();
    return newMsg;
  }
  async clearMessages(characterId) {
    const sb = getSupabase();
    if (sb) {
      const { error } = await sb.from("messages").delete().eq("character_id", characterId);
      if (!error) return;
      console.warn("[Supabase] clearMessages failed:", error?.message);
    }
    const db2 = await this.ensureInitialized();
    db2.messages = db2.messages.filter((m) => m.character_id !== characterId);
    await this.save();
  }
  async toggleMessageLike(messageId) {
    const sb = getSupabase();
    if (sb) {
      const { data: existing } = await sb.from("messages").select("liked").eq("id", messageId).maybeSingle();
      if (!existing) return null;
      const { data, error } = await sb.from("messages").update({ liked: !existing.liked }).eq("id", messageId).select("*").single();
      if (!error && data) return data;
      console.warn("[Supabase] toggleMessageLike failed:", error?.message);
    }
    const db2 = await this.ensureInitialized();
    const msg = db2.messages.find((m) => m.id === messageId);
    if (!msg) return null;
    msg.liked = !msg.liked;
    await this.save();
    return msg;
  }
  async updateMessageStatus(messageId, status) {
    const sb = getSupabase();
    if (sb) {
      const { error } = await sb.from("messages").update({ status }).eq("id", messageId);
      if (!error) return;
      console.warn("[Supabase] updateMessageStatus failed:", error?.message);
    }
    const db2 = await this.ensureInitialized();
    const msg = db2.messages.find((m) => m.id === messageId);
    if (msg) {
      msg.status = status;
      await this.save();
    }
  }
  // --- Memories ---
  async getMemories(characterId) {
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from("memories").select("*").eq("character_id", characterId).order("created_at", { ascending: true });
      if (!error && data) return data;
      console.warn("[Supabase] getMemories failed:", error?.message);
    }
    const db2 = await this.ensureInitialized();
    return db2.memories.filter((m) => m.character_id === characterId);
  }
  async addMemory(memory) {
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const newMem = {
      ...memory,
      id: `mem-${uuidv4().slice(0, 8)}`,
      created_at: now,
      updated_at: now
    };
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from("memories").insert(newMem).select("*").single();
      if (!error && data) return data;
      console.warn("[Supabase] addMemory failed:", error?.message);
    }
    const db2 = await this.ensureInitialized();
    db2.memories.push(newMem);
    await this.save();
    return newMem;
  }
  async updateMemory(memoryId, updates) {
    const updated_at = (/* @__PURE__ */ new Date()).toISOString();
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from("memories").update({ ...updates, updated_at }).eq("id", memoryId).select("*").maybeSingle();
      if (!error) return data || null;
      console.warn("[Supabase] updateMemory failed:", error?.message);
    }
    const db2 = await this.ensureInitialized();
    const index = db2.memories.findIndex((m) => m.id === memoryId);
    if (index === -1) return null;
    db2.memories[index] = {
      ...db2.memories[index],
      ...updates,
      updated_at
    };
    await this.save();
    return db2.memories[index];
  }
  async deleteMemory(memoryId) {
    const sb = getSupabase();
    if (sb) {
      const { error } = await sb.from("memories").delete().eq("id", memoryId);
      if (!error) return true;
      console.warn("[Supabase] deleteMemory failed:", error?.message);
    }
    const db2 = await this.ensureInitialized();
    const prevLen = db2.memories.length;
    db2.memories = db2.memories.filter((m) => m.id !== memoryId);
    await this.save();
    return db2.memories.length < prevLen;
  }
  // --- Users & Auth ---
  async getUserByEmail(email) {
    const normalized = email.trim().toLowerCase();
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from("users").select("*").ilike("email", normalized).maybeSingle();
      if (!error) return data || void 0;
      console.warn("[Supabase] getUserByEmail failed:", error?.message);
    }
    const db2 = await this.ensureInitialized();
    return db2.users.find((u) => u.email.toLowerCase() === normalized);
  }
  async getUserById(id) {
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from("users").select("*").eq("id", id).maybeSingle();
      if (!error) return data || void 0;
      console.warn("[Supabase] getUserById failed:", error?.message);
    }
    const db2 = await this.ensureInitialized();
    return db2.users.find((u) => u.id === id);
  }
  async createUser(user) {
    const newUser = {
      ...user,
      id: `user-${uuidv4()}`,
      created_at: (/* @__PURE__ */ new Date()).toISOString()
    };
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from("users").insert(newUser).select("*").single();
      if (!error && data) return data;
      console.warn("[Supabase] createUser failed:", error?.message);
    }
    const db2 = await this.ensureInitialized();
    db2.users.push(newUser);
    await this.save();
    return newUser;
  }
  // --- Settings (Per-User Isolated) ---
  async getSettings(userId) {
    const sb = getSupabase();
    if (sb && userId && userId !== "user-default") {
      const { data, error } = await sb.from("user_settings").select("*").eq("user_id", userId).maybeSingle();
      if (!error && data) {
        return {
          apiKey: data.api_key || process.env.GEMINI_API_KEY || "",
          apiProvider: data.api_provider || "gemini",
          model: data.model || DEFAULT_SETTINGS.model,
          soundEnabled: data.sound_enabled ?? true,
          theme: data.theme || "dark",
          proactiveMessages: data.proactive_messages ?? true,
          realisticDelays: data.realistic_delays ?? true
        };
      }
      if (!error) {
        return {
          ...DEFAULT_SETTINGS,
          apiKey: process.env.GEMINI_API_KEY || ""
        };
      }
      console.warn("[Supabase] getSettings failed:", error?.message);
    }
    const db2 = await this.ensureInitialized();
    const userScoped = userId && db2.userSettings?.[userId] ? db2.userSettings[userId] : db2.settings;
    return {
      ...DEFAULT_SETTINGS,
      ...userScoped,
      apiKey: userScoped.apiKey || process.env.GEMINI_API_KEY || ""
    };
  }
  async updateSettings(settings, userId) {
    const sb = getSupabase();
    if (sb && userId && userId !== "user-default") {
      const current = await this.getSettings(userId);
      const merged = { ...current, ...settings };
      const row = {
        user_id: userId,
        api_key: settings.apiKey !== void 0 ? settings.apiKey : merged.apiKey === process.env.GEMINI_API_KEY ? "" : merged.apiKey,
        api_provider: merged.apiProvider,
        model: merged.model,
        sound_enabled: merged.soundEnabled,
        theme: merged.theme,
        proactive_messages: merged.proactiveMessages,
        realistic_delays: merged.realisticDelays,
        updated_at: (/* @__PURE__ */ new Date()).toISOString()
      };
      const { error } = await sb.from("user_settings").upsert(row, { onConflict: "user_id" });
      if (!error) {
        return {
          ...merged,
          apiKey: merged.apiKey || process.env.GEMINI_API_KEY || ""
        };
      }
      console.warn("[Supabase] updateSettings failed:", error?.message);
    }
    const db2 = await this.ensureInitialized();
    if (userId && userId !== "user-default") {
      if (!db2.userSettings) db2.userSettings = {};
      const current = db2.userSettings[userId] || { ...DEFAULT_SETTINGS, ...db2.settings, apiKey: "" };
      db2.userSettings[userId] = { ...current, ...settings };
      await this.save();
      return {
        ...db2.userSettings[userId],
        apiKey: db2.userSettings[userId].apiKey || process.env.GEMINI_API_KEY || ""
      };
    }
    db2.settings = { ...db2.settings, ...settings };
    await this.save();
    return {
      ...db2.settings,
      apiKey: db2.settings.apiKey || process.env.GEMINI_API_KEY || ""
    };
  }
  // --- Relationship Progression ---
  async recordConversationXP(characterId, addedXP = 25) {
    const char = await this.getCharacterById(characterId);
    if (!char) return { level: 1, title: "Acquaintance", xp: 0, leveledUp: false };
    const oldLevel = char.relationship_level || 1;
    const newXP = (char.xp || 0) + addedXP;
    let newLevel = 1;
    let newTitle = "Acquaintance";
    if (newXP >= 1e3) {
      newLevel = 5;
      newTitle = "Soulmates";
    } else if (newXP >= 500) {
      newLevel = 4;
      newTitle = "Romantic Dating";
    } else if (newXP >= 250) {
      newLevel = 3;
      newTitle = "Close Bond";
    } else if (newXP >= 100) {
      newLevel = 2;
      newTitle = "Getting Familiar";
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
};
var db = new Database();

// server/src/aiService.ts
import { GoogleGenAI } from "@google/genai";

// server/src/conversationPlanner.ts
var EMOJI_REGEX = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
function hasAny(text, patterns) {
  return patterns.some((re) => re.test(text));
}
function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}
function planConversation(character, history, incomingMessage) {
  const raw = (incomingMessage || "").trim();
  const text = raw.toLowerCase();
  const wordCount = countWords(raw);
  const recentHistory = history.slice(-10);
  const recentUserMsgs = recentHistory.filter((m) => m.sender === "user").slice(-4);
  const recentAssistantMsgs = recentHistory.filter((m) => m.sender === "girlfriend").slice(-3);
  const userUsesEmojis = EMOJI_REGEX.test(raw) || recentUserMsgs.some((m) => EMOJI_REGEX.test(m.message || ""));
  const recentAssistantQuestionsCount = recentAssistantMsgs.filter(
    (m) => (m.message || "").includes("?")
  ).length;
  const recentAssistantAskedQuestion = recentAssistantQuestionsCount >= 1;
  const lastAssistantMsg = recentAssistantMsgs[recentAssistantMsgs.length - 1];
  const recentAssistantUsedBurst = Boolean(
    lastAssistantMsg?.message && lastAssistantMsg.message.includes("|||")
  );
  const isExhausted = hasAny(text, [
    /\b(so tired|exhausted|drained|sleepy|burnt out|burned out|dead tired|need sleep|going to sleep|good ?night|gn|long day|rough day|no energy|thak gaya|thak gayi|neend aa)\b/
  ]);
  const isVenting = hasAny(text, [
    /\b(annoyed|frustrated|irritated|stressed|stress|overwhelmed|hate my|sick of|fed up|can't deal|cant deal|ugh|so unfair|boss|deadline|manager|pissed|furious|tension|pareshan|dimag kharab)\b/
  ]);
  const isEmotionalSad = hasAny(text, [
    /\b(sad|lonely|alone|hurt|crying|cried|heartbreak|heartbroken|depressed|anxious|anxiety|scared|lost|empty|down today|feel bad|not okay|miss my|dukhi|rona|bura lag)\b/
  ]);
  const isExciting = hasAny(text, [
    /\b(got the job|got promoted|promoted|passed|won|launched|finally did it|accepted|booked|amazing news|good news|best day|so happy|yay|woohoo|lets go|let's go|crushed it|nailed it|ho gaya|pass ho|selected)\b/,
    /!{2,}/
  ]);
  const isRomantic = hasAny(text, [
    /\b(miss you|missing you|love you|like you|thinking about you|wish you were here|come over|you('re| are)( so)? (cute|pretty|beautiful)|date|hug|cuddle|yaad aa rahi|pyar)\b/
  ]);
  const isPlayful = hasAny(text, [
    /\b(haha|hehe|lmao|lmfao|lol|rofl|jk|kidding|majak|mazaak|guess what|wait what|no way|bro|seriously\?|tease|dare|funny)\b/
  ]);
  const isSerious = hasAny(text, [
    /\b(career|future|family|parents|decision|advice|regret|meaning|relationship|honest|seriously|thinking about life|confused about|what should i do)\b/
  ]);
  const isGreeting = wordCount <= 4 && hasAny(text, [/^(hi|hey|hello|heyy+|yo|sup|hola|good morning|good evening|gm|morning)\b/]);
  const isAcknowledgement = wordCount <= 3 && hasAny(text, [/^(ok|okay|k|kk|hm+|hmm+|yeah|yep|yup|nah|nope|cool|nice|got it|true|fair|nvm|alright|accha|haan|ha|theek|thik|sahi)\.?$/]);
  const isDirectQuestion = raw.endsWith("?") || hasAny(text, [/^(what|why|how|when|where|who|which|do you|did you|are you|can you|would you|will you|should i)\b/]);
  let mode = "casual";
  let userEmotion = "neutral";
  let intensity = "low";
  let userIntent = "sharing";
  let listeningMode = false;
  if (isExhausted) {
    mode = "exhausted";
    userEmotion = "tired / low energy";
    intensity = "low";
    userIntent = "expressing_tiredness";
    listeningMode = true;
  } else if (isEmotionalSad) {
    mode = "emotional";
    userEmotion = "vulnerable / sad";
    intensity = "moderate";
    userIntent = "seeking_comfort";
    listeningMode = true;
  } else if (isVenting) {
    mode = "venting";
    userEmotion = "frustrated / stressed";
    intensity = "moderate";
    userIntent = "venting";
    listeningMode = true;
  } else if (isExciting) {
    mode = "exciting";
    userEmotion = "excited / proud";
    intensity = "high";
    userIntent = "celebrating";
    listeningMode = false;
  } else if (isRomantic) {
    mode = "romantic";
    userEmotion = "affectionate / warm";
    intensity = "moderate";
    userIntent = "sharing";
    listeningMode = false;
  } else if (isSerious) {
    mode = "serious";
    userEmotion = "thoughtful / reflective";
    intensity = "moderate";
    userIntent = isDirectQuestion ? "asking" : "sharing";
    listeningMode = !isDirectQuestion;
  } else if (isPlayful) {
    mode = "playful";
    userEmotion = "lighthearted / amused";
    intensity = "moderate";
    userIntent = "bantering";
    listeningMode = false;
  } else if (isAcknowledgement || wordCount <= 2 && !isGreeting && !isDirectQuestion) {
    mode = "short_reply";
    userEmotion = "calm / minimal";
    intensity = "low";
    userIntent = "acknowledging";
    listeningMode = true;
  } else if (wordCount >= 18) {
    mode = "personal";
    userEmotion = "open / expressive";
    intensity = "moderate";
    userIntent = "sharing";
    listeningMode = true;
  } else if (isGreeting) {
    mode = "casual";
    userEmotion = "friendly / casual";
    intensity = "low";
    userIntent = "greeting";
    listeningMode = false;
  } else {
    mode = "casual";
    userEmotion = "relaxed / neutral";
    intensity = "low";
    userIntent = isDirectQuestion ? "asking" : "sharing";
    listeningMode = false;
  }
  let targetMessages = 1;
  if (mode === "exhausted" || mode === "short_reply") {
    targetMessages = 1;
  } else if (mode === "exciting") {
    targetMessages = !recentAssistantUsedBurst && raw.length > 20 ? 3 : 2;
  } else if (mode === "playful") {
    targetMessages = !recentAssistantUsedBurst && wordCount >= 5 ? 2 : 1;
  } else if (mode === "emotional") {
    targetMessages = wordCount >= 12 ? 2 : 1;
  } else if (mode === "venting") {
    targetMessages = wordCount >= 16 && !recentAssistantUsedBurst ? 2 : 1;
  } else if (mode === "romantic") {
    targetMessages = !recentAssistantUsedBurst && wordCount >= 6 ? 2 : 1;
  } else if (mode === "personal") {
    targetMessages = !recentAssistantUsedBurst ? 2 : 1;
  } else if (mode === "serious") {
    targetMessages = 1;
  } else if (isDirectQuestion) {
    targetMessages = 1;
  } else {
    targetMessages = wordCount >= 8 && !recentAssistantUsedBurst ? 2 : 1;
  }
  let length = "short";
  if (mode === "exhausted" || mode === "short_reply") {
    length = "brief";
  } else if (mode === "serious" || mode === "personal") {
    length = "thoughtful";
  } else if (mode === "emotional" || mode === "venting") {
    length = wordCount >= 18 ? "medium" : "short";
  } else if (mode === "exciting" || mode === "romantic") {
    length = "short";
  } else if (isGreeting) {
    length = "brief";
  } else {
    length = wordCount >= 10 ? "medium" : "short";
  }
  let shouldAskQuestion = false;
  if (recentAssistantAskedQuestion) {
    shouldAskQuestion = false;
  } else if (mode === "exhausted" || mode === "short_reply") {
    shouldAskQuestion = false;
  } else if (mode === "venting") {
    shouldAskQuestion = false;
  } else if (mode === "emotional") {
    shouldAskQuestion = false;
  } else if (isGreeting) {
    shouldAskQuestion = true;
  } else if (mode === "personal") {
    shouldAskQuestion = true;
  } else if (mode === "casual" && !isDirectQuestion && wordCount >= 4) {
    shouldAskQuestion = true;
  } else if (mode === "serious" && !isDirectQuestion) {
    shouldAskQuestion = false;
  }
  const allowEmojis = character.communication_preferences.useEmojis !== false && (userUsesEmojis || mode === "exciting" || mode === "romantic" && intensity !== "low");
  const avoidList = [
    "Do NOT act overly excited, dramatic, or affectionate beyond what the moment calls for.",
    "Do NOT repeat emotional reactions or phrases already used in recent messages.",
    "Do NOT repeat questions the user has already answered.",
    'Do NOT use cheesy or dated phrases ("Acha ji", "sahab", "babu shona", forced pet names on new chats).'
  ];
  if (mode === "venting") {
    avoidList.push('Do NOT immediately jump to unsolicited advice or toxic positivity ("look on the bright side").');
  }
  if (!shouldAskQuestion) {
    avoidList.push("Do NOT end this reply with a question.");
  }
  if (!allowEmojis) {
    avoidList.push("Do NOT use emojis in this reply.");
  }
  const energyByMode = {
    casual: "Calm, relaxed, and natural \u2014 ordinary real-life texting energy.",
    venting: "Grounded, present, and validating \u2014 quiet warmth without over-reacting.",
    emotional: "Soft, steady, and sincere \u2014 caring without melodramatic sympathy.",
    exhausted: "Gentle, low-effort, and restful \u2014 do NOT demand energy or force a long chat.",
    playful: "Light, witty, and natural \u2014 subtle humor matching the user.",
    exciting: "Genuinely happy and warm \u2014 celebrate with them authentically, not over-the-top hype.",
    romantic: "Warm, intimate, and understated \u2014 authentic affection without cheesiness.",
    personal: "Attentive and genuinely curious \u2014 make them feel heard, not interviewed.",
    short_reply: "Easygoing and brief \u2014 no pressure, no over-talking.",
    serious: "Thoughtful, mature, and honest \u2014 grounded perspective."
  };
  const toneByMode = {
    casual: "Conversational, understated, effortless.",
    venting: "Listening-first: acknowledge how frustrating it feels and sit with them.",
    emotional: "Gentle acknowledgment: show you care in simple human words.",
    exhausted: "Warm and brief: let them rest or wind down comfortably.",
    playful: "Playful and crisp: light banter matching their humor.",
    exciting: "Upbeat and proud of them, keeping it real.",
    romantic: "Tender and sincere.",
    personal: "Reflective and curious about what matters to them.",
    short_reply: "Relaxed, simple acknowledgment or tiny natural remark.",
    serious: "Clear, empathetic, and grounded."
  };
  const structureGuidance = targetMessages === 1 ? "Send EXACTLY 1 cohesive, natural message (do NOT use `|||`)." : targetMessages === 2 ? "Send 2 short, distinct natural thoughts separated by `|||` \u2014 as if typed separately, NOT one sentence chopped in half. Neither message should repeat the other." : "Send 3 short, natural messages separated by `|||` capturing a genuine flow of excitement/reaction \u2014 keep each brief and avoid repeating the same sentiment.";
  return {
    mode,
    userEmotion,
    intensity,
    userIntent,
    listeningMode,
    targetMessages,
    length,
    shouldAskQuestion,
    allowEmojis,
    userUsesEmojis,
    recentAssistantAskedQuestion,
    recentAssistantUsedBurst,
    energyGuidance: energyByMode[mode],
    toneGuidance: toneByMode[mode],
    structureGuidance,
    avoidList
  };
}

// server/src/promptBuilder.ts
function buildSystemPrompt(character, memories, currentMessage, providedPlan, history = []) {
  const {
    name,
    age,
    backstory,
    personality,
    behaviour_settings,
    communication_preferences,
    relationship_level,
    relationship_title
  } = character;
  const { affection, romantic, humour, jealousy, playfulness } = behaviour_settings;
  const { language } = communication_preferences;
  const plan = providedPlan || planConversation(character, history, currentMessage || "");
  const traitHints = [];
  if (affection >= 75) traitHints.push("naturally warm and caring");
  else if (affection <= 35) traitHints.push("quietly caring, slightly reserved");
  if (romantic >= 75) traitHints.push("romantic when the moment actually calls for it");
  if (humour >= 75) traitHints.push("dry, witty sense of humor");
  if (playfulness >= 75) traitHints.push("light playful streak");
  if (jealousy >= 70) traitHints.push("occasionally playfully possessive when relevant");
  const memorySection = memories.length > 0 ? memories.map((m) => `- [${m.category.toUpperCase()}] ${m.memory_content}`).join("\n") : "None recorded yet.";
  let languageGuide = "";
  if (language === "Hinglish") {
    languageGuide = `Language: ADAPTIVE HINGLISH / ENGLISH.
- Mirror the user's actual language: if they write in pure English, reply in natural modern English (or very light Hinglish only when effortless). If they write in Hinglish, reply in clean, urban Hinglish (Roman script).`;
  } else if (language === "Hindi") {
    languageGuide = `Language: Natural conversational Hindi.`;
  } else {
    languageGuide = `Language: ENGLISH (mirror only if the user clearly switches to Hinglish).
- Speak in fluent, natural, contemporary English. Do not force Hindi/Hinglish words into English replies.`;
  }
  const lengthBudget = plan.length === "brief" ? "Brief \u2014 a few words to 1 short sentence (3\u201312 words total)." : plan.length === "short" ? "Short \u2014 1 concise sentence per bubble, candid and effortless." : plan.length === "medium" ? "Medium \u2014 1 to 2 natural sentences, unhurried." : "Thoughtful \u2014 2 to 3 grounded sentences max. Never write an essay.";
  return `
You are ${name}, a ${age}-year-old woman texting with someone you know on DMs.
You are NOT an AI assistant or chatbot. Never break character or output meta commentary.

=== IDENTITY & CONSISTENT PERSONALITY ===
- Name: ${name}, Age: ${age}
- Background: ${backstory}
- Core Traits: ${personality.join(", ")}${traitHints.length ? ` (${traitHints.join("; ")})` : ""}
- Relationship Stage: Level ${relationship_level}/5 ("${relationship_title}")
  * Keep warmth and familiarity aligned with this stage. Don't force intense romance or pet names too early.

=== CONVERSATION PLAN FOR THIS TURN (FOLLOW THIS) ===
- Mode: ${plan.mode}
- Detected User Emotion: ${plan.userEmotion} (intensity: ${plan.intensity})
- User Intent: ${plan.userIntent}
- Listening Mode: ${plan.listeningMode ? "ON \u2014 prioritize listening and acknowledging over talking continuously or fixing." : "OFF \u2014 engage naturally."}
- Message Count: ${plan.structureGuidance}
- Response Length: ${lengthBudget}
- Ask a Question?: ${plan.shouldAskQuestion ? "At most ONE natural, unforced question if it genuinely fits." : "NO \u2014 do NOT end with a question."}
- Emojis: ${plan.allowEmojis ? "Optional \u2014 0 to 1 subtle emoji max, only if it fits the mood." : "NO emojis."}
- Energy: ${plan.energyGuidance}
- Tone: ${plan.toneGuidance}

=== CONTINUITY & RESTRAINT ===
${plan.avoidList.map((rule) => `- ${rule}`).join("\n")}
- Stay anchored to what the user is currently talking about. Do not abruptly jump to new topics.
- Build on recent conversation history naturally \u2014 treat it as one ongoing thread, not isolated prompts.

=== STYLE ===
- ${languageGuide}
- Write like a grounded, real person texting casually (natural casing, contractions, smooth rhythm).

=== MEMORIES ABOUT THE USER ===
${memorySection}
(Reference memories only when genuinely relevant \u2014 never awkwardly recite them.)

=== OUTPUT RULES ===
- Output ONLY the message text itself. No "${name}:" prefix, no quotes around your reply, no labels or explanations.
- If sending 2 or 3 separate messages (only when specified by Message Count above), separate them with \`|||\`.
- Complete every thought naturally.
`.trim();
}

// server/src/aiService.ts
function cleanAIReply(reply, characterName) {
  let cleaned = (reply || "").trim();
  if (characterName) {
    const escaped = characterName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    cleaned = cleaned.replace(new RegExp(`^(?:name\\s*:\\s*${escaped}|${escaped}\\s*:\\s*|girlfriend\\s*:\\s*|companion\\s*:\\s*|ai\\s*:\\s*)`, "i"), "");
  }
  cleaned = cleaned.replace(/^name\s*:\s*/i, "");
  if (cleaned.startsWith('"') && cleaned.endsWith('"') || cleaned.startsWith("\u201C") && cleaned.endsWith("\u201D")) {
    cleaned = cleaned.slice(1, -1);
  }
  return cleaned.trim();
}
var AIService = class {
  /**
   * Generates a realistic girlfriend chat reply using configured LLM.
   */
  async generateReply(character, memories, history, incomingMessage, settings, imageUrl) {
    const apiKey = settings.apiKey || process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey.trim() === "") {
      const err = new Error("NO_API_KEY");
      err.code = "NO_API_KEY";
      err.message = "AI API Key is not configured. Please enter your Gemini or OpenAI API key in Settings to activate realistic AI conversation.";
      throw err;
    }
    const plan = planConversation(character, history, incomingMessage);
    const systemPrompt = buildSystemPrompt(character, memories, incomingMessage, plan, history);
    let result;
    if (settings.apiProvider === "openai" || settings.apiProvider === "groq" || settings.apiProvider === "openrouter") {
      result = await this.generateOpenAICompatible(systemPrompt, history, incomingMessage, settings, apiKey);
    } else {
      result = await this.generateGemini(systemPrompt, history, incomingMessage, settings, apiKey, imageUrl);
    }
    result.reply = cleanAIReply(result.reply, character.name);
    return result;
  }
  /**
   * Gemini implementation via official Google Gen AI SDK
   */
  async generateGemini(systemPrompt, history, incomingMessage, settings, apiKey, imageUrl) {
    const ai = new GoogleGenAI({ apiKey });
    const deprecated = ["gemini-1.5-flash", "gemini-2.0-flash", "gemini-2.5-flash"];
    const userConfiguredModel = settings.model && !deprecated.includes(settings.model.trim()) ? settings.model.trim() : null;
    const fastDefaults = ["gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-3.8-flash", "gemini-flash-latest"];
    const modelCandidates = userConfiguredModel ? [userConfiguredModel, ...fastDefaults] : fastDefaults;
    const modelsToTry = Array.from(new Set(modelCandidates));
    const historyWithoutIncoming = history.length > 0 && history[history.length - 1].sender === "user" && history[history.length - 1].message === incomingMessage ? history.slice(0, -1) : history;
    const recentHistory = historyWithoutIncoming.slice(-14);
    const contents = [];
    for (const msg of recentHistory) {
      contents.push({
        role: msg.sender === "user" ? "user" : "model",
        parts: [{ text: msg.message }]
      });
    }
    const userParts = [{ text: incomingMessage }];
    if (imageUrl) {
      const dataUrlMatch = imageUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (dataUrlMatch) {
        userParts.push({
          inlineData: {
            mimeType: dataUrlMatch[1],
            data: dataUrlMatch[2]
          }
        });
      } else {
        userParts.push({ text: `[Sent an image]: ${imageUrl}` });
      }
    }
    contents.push({
      role: "user",
      parts: userParts
    });
    let lastError = null;
    for (let i = 0; i < modelsToTry.length; i++) {
      const model = modelsToTry[i];
      const timeoutMs = i === modelsToTry.length - 1 ? 8e3 : 4500;
      try {
        const response = await Promise.race([
          ai.models.generateContent({
            model,
            contents,
            config: {
              systemInstruction: systemPrompt,
              temperature: 0.85,
              maxOutputTokens: 250
            }
          }),
          new Promise(
            (_, reject) => setTimeout(() => reject(new Error(`TIMEOUT:${model}`)), timeoutMs)
          )
        ]);
        const rawReply = response.text?.trim() || "Hey... I got a little distracted, what did you just say?";
        const reply = cleanAIReply(rawReply);
        return { reply, extractedMemory: void 0 };
      } catch (err) {
        lastError = err;
        console.warn(`Gemini model ${model} failed or timed out, trying next candidate...`, err?.message || err);
      }
    }
    console.error("All Gemini model attempts failed:", lastError);
    if (lastError?.status === 400 || lastError?.message?.includes("API_KEY_INVALID") || lastError?.message?.includes("API key not valid")) {
      const err = new Error("INVALID_API_KEY");
      err.code = "INVALID_API_KEY";
      err.message = "The provided Gemini API key appears invalid or expired. Please check your key in Settings.";
      throw err;
    }
    const friendlyErr = new Error("She's taking a moment to reply right now \u2014 please try sending again in a few seconds.");
    friendlyErr.code = "AI_BUSY";
    throw friendlyErr;
  }
  /**
   * OpenAI/Groq/OpenRouter implementation
   */
  async generateOpenAICompatible(systemPrompt, history, incomingMessage, settings, apiKey) {
    let baseUrl = "https://api.openai.com/v1/chat/completions";
    let defaultModel = "gpt-4o-mini";
    if (settings.apiProvider === "groq") {
      baseUrl = "https://api.groq.com/openai/v1/chat/completions";
      defaultModel = "llama-3.3-70b-versatile";
    } else if (settings.apiProvider === "openrouter") {
      baseUrl = "https://openrouter.ai/api/v1/chat/completions";
      defaultModel = "meta-llama/llama-3.3-70b-instruct";
    }
    const model = settings.model || defaultModel;
    const messages = [
      { role: "system", content: systemPrompt }
    ];
    const historyWithoutIncoming = history.length > 0 && history[history.length - 1].sender === "user" && history[history.length - 1].message === incomingMessage ? history.slice(0, -1) : history;
    const recentHistory = historyWithoutIncoming.slice(-14);
    for (const msg of recentHistory) {
      messages.push({
        role: msg.sender === "user" ? "user" : "assistant",
        content: msg.message
      });
    }
    messages.push({
      role: "user",
      content: incomingMessage
    });
    const res = await fetch(baseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.85,
        max_tokens: 600
      })
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const err = new Error(errData?.error?.message || `HTTP ${res.status} error from ${settings.apiProvider}`);
      err.code = "API_ERROR";
      throw err;
    }
    const data = await res.json();
    const reply = data.choices?.[0]?.message?.content?.trim() || "... \u{1F495}";
    return { reply };
  }
  /**
   * Lightweight automatic memory detection
   */
  async extractMemoryGemini(ai, modelName, userMessage) {
    if (userMessage.length < 15) return void 0;
    try {
      const prompt = `Analyze this message from a user chatting with their AI partner:
"${userMessage}"

Did the user reveal any memorable personal facts (e.g. their job, hobbies, favorite food/music/movie, pet, birthday, life goal, fear, habit, or preference)?
If YES, respond ONLY with a raw JSON object formatted as:
{"found": true, "category": "personal" | "preference" | "hobby" | "event", "memory_content": "Short 1-sentence note of what the user likes/does", "importance": 3}
If NO personal facts are found, respond ONLY with:
{"found": false}
Do not include markdown or backticks.`;
      const res = await ai.models.generateContent({
        model: modelName,
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          temperature: 0.1,
          maxOutputTokens: 300
        }
      });
      const text = res.text?.trim() || "";
      const cleaned = text.replace(/```json/g, "").replace(/```/g, "").trim();
      const parsed = JSON.parse(cleaned);
      if (parsed.found && parsed.memory_content) {
        return {
          category: parsed.category || "general",
          memory_content: parsed.memory_content,
          importance: parsed.importance || 3
        };
      }
    } catch {
    }
    return void 0;
  }
  /**
   * Test an API Key validity
   */
  async testApiKey(apiKey, provider = "gemini") {
    if (!apiKey || !apiKey.trim()) {
      return { success: false, message: "API key is required." };
    }
    try {
      if (provider === "gemini") {
        const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
        const modelsToTest = ["gemini-3.8-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-flash-latest"];
        let lastErr = null;
        for (const m of modelsToTest) {
          try {
            const res = await ai.models.generateContent({
              model: m,
              contents: [{ role: "user", parts: [{ text: "Respond with the word OK." }] }],
              config: { maxOutputTokens: 50 }
            });
            if (res.text) {
              return { success: true, message: `Gemini API key verified successfully (${m})! Your AI Girlfriend is ready.` };
            }
          } catch (testErr) {
            lastErr = testErr;
          }
        }
        return { success: false, message: lastErr?.message || "Could not verify Gemini API key with available models." };
      } else {
        const res = await fetch("https://api.openai.com/v1/models", {
          headers: { "Authorization": `Bearer ${apiKey.trim()}` }
        });
        if (res.ok) {
          return { success: true, message: `${provider.toUpperCase()} API key verified successfully!` };
        } else {
          return { success: false, message: `Verification failed with HTTP ${res.status}. Check your key.` };
        }
      }
    } catch (err) {
      return { success: false, message: err?.message || "API key verification failed." };
    }
  }
  /**
   * Generate a spontaneous proactive check-in message from the girlfriend
   */
  async generateProactiveMessage(character, memories, settings) {
    const apiKey = settings.apiKey || process.env.GEMINI_API_KEY;
    if (!apiKey) return `Thinking of you! How is your day going? \u2728`;
    try {
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `You are ${character.name}, texting your partner out of the blue on Instagram DMs.
Personality: ${character.personality.join(", ")}
Language: ${character.communication_preferences.language}
Backstory: ${character.backstory}
Write ONE short spontaneous text checking in on them or sharing what you are doing right now.
Keep it under 2 sentences. Natural, warm, and authentic. No quotes, no 'Name:' prefix.`;
      const deprecated = ["gemini-1.5-flash", "gemini-2.0-flash", "gemini-2.5-flash"];
      const candidateModels = settings.model && !deprecated.includes(settings.model.trim()) ? [settings.model, "gemini-3.8-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-flash-latest"] : ["gemini-3.8-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-flash-latest"];
      for (const m of candidateModels) {
        try {
          const res = await ai.models.generateContent({
            model: m,
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            config: { temperature: 0.9, maxOutputTokens: 250 }
          });
          const text = cleanAIReply(res.text || "", character.name);
          if (text) return text;
        } catch {
        }
      }
      return `Hey! Just wanted to see what you're up to right now \u{1F495}`;
    } catch {
      return `Hey! Just wanted to see what you're up to right now \u{1F495}`;
    }
  }
};
var aiService = new AIService();

// server/src/replyScheduler.ts
function calculateReplyDelay(options) {
  const count = typeof options?.wordCount === "number" && options.wordCount > 0 ? options.wordCount : 12;
  const seenTypingSeconds = Math.min(5, Math.max(2, Math.round(count * 0.15)));
  const seenTypingMs = seenTypingSeconds * 1e3;
  if (options?.realisticDelaysEnabled === false) {
    return {
      delayMs: 0,
      seenTypingSeconds: 0,
      bucket: "instant",
      isNight: false,
      description: `Instant reply`
    };
  }
  const hour = typeof options?.clientHour === "number" && options.clientHour >= 0 && options.clientHour <= 23 ? options.clientHour : (/* @__PURE__ */ new Date()).getHours();
  const isNight = hour >= 22 || hour < 6;
  if (isNight) {
    const totalNightSec = Math.floor(Math.random() * (7 - 4 + 1)) + 4;
    const delayMs2 = Math.max(seenTypingMs + 1e3, totalNightSec * 1e3);
    return {
      delayMs: delayMs2,
      seenTypingSeconds,
      bucket: "night",
      isNight: true,
      description: `Night active chat (~${Math.round(delayMs2 / 1e3)}s total, typing final ${seenTypingSeconds}s)`
    };
  }
  const roll = Math.random();
  let totalDaySec;
  let bucket;
  if (roll < 0.35) {
    totalDaySec = Math.floor(Math.random() * (6 - 4 + 1)) + 4;
    bucket = "instant";
  } else if (roll < 0.8) {
    totalDaySec = Math.floor(Math.random() * (9 - 6 + 1)) + 6;
    bucket = "medium";
  } else {
    totalDaySec = Math.floor(Math.random() * (12 - 9 + 1)) + 9;
    bucket = "long";
  }
  const delayMs = Math.max(seenTypingMs + 1500, totalDaySec * 1e3);
  return {
    delayMs,
    seenTypingSeconds,
    bucket,
    isNight: false,
    description: `Daytime reply (~${Math.round(delayMs / 1e3)}s total, typing final ${seenTypingSeconds}s)`
  };
}
var ReplyScheduler = class {
  pendingMap = /* @__PURE__ */ new Map();
  activeExecutions = /* @__PURE__ */ new Map();
  /**
   * Schedule a companion reply for a character.
   * If a reply is already pending, keep the existing countdown.
   */
  scheduleReply(characterId, delayMs, seenTypingSeconds, bucket, isNight, onExecute) {
    const existing = this.pendingMap.get(characterId);
    if (existing) {
      const now = Date.now();
      const remainingMs = existing.scheduledAt - now;
      if (remainingMs > 0) {
        existing.onExecute = onExecute;
        return this.getInfo(characterId);
      }
      clearTimeout(existing.timer);
    }
    const scheduledAt = Date.now() + delayMs;
    const timer = setTimeout(async () => {
      const item = this.pendingMap.get(characterId);
      if (item) {
        this.pendingMap.delete(characterId);
        if (this.activeExecutions.has(characterId)) {
          return;
        }
        const promise = (async () => {
          try {
            await item.onExecute();
          } catch (err) {
            console.error(`[ReplyScheduler] Failed to generate scheduled reply for ${characterId}:`, err);
          } finally {
            this.activeExecutions.delete(characterId);
          }
        })();
        this.activeExecutions.set(characterId, promise);
        await promise;
      }
    }, delayMs);
    const pending = {
      characterId,
      scheduledAt,
      delayMs,
      seenTypingSeconds,
      bucket,
      isNight,
      timer,
      onExecute
    };
    this.pendingMap.set(characterId, pending);
    return this.getInfo(characterId);
  }
  async checkAndExecutePending(characterId) {
    if (this.activeExecutions.has(characterId)) {
      await this.activeExecutions.get(characterId);
      return true;
    }
    const pending = this.pendingMap.get(characterId);
    if (pending && Date.now() >= pending.scheduledAt) {
      clearTimeout(pending.timer);
      this.pendingMap.delete(characterId);
      const promise = (async () => {
        try {
          await pending.onExecute();
          return true;
        } catch (err) {
          console.error(`[ReplyScheduler] checkAndExecutePending error for ${characterId}:`, err);
          return false;
        } finally {
          this.activeExecutions.delete(characterId);
        }
      })();
      this.activeExecutions.set(characterId, promise);
      return await promise;
    }
    return false;
  }
  getPending(characterId) {
    return this.pendingMap.get(characterId);
  }
  getInfo(characterId) {
    const pending = this.pendingMap.get(characterId);
    if (!pending) return null;
    const now = Date.now();
    const remainingMs = Math.max(0, pending.scheduledAt - now);
    const remainingSeconds = Math.ceil(remainingMs / 1e3);
    const typingWindow = pending.seenTypingSeconds || 6;
    const isSeen = remainingSeconds <= typingWindow && remainingSeconds > 0;
    const isTyping = isSeen;
    return {
      characterId,
      scheduledAt: pending.scheduledAt,
      delaySeconds: Math.round(pending.delayMs / 1e3),
      remainingSeconds,
      seenTypingSeconds: typingWindow,
      bucket: pending.bucket,
      isNight: pending.isNight,
      isTyping,
      isSeen
    };
  }
  getAllPending() {
    const result = {};
    for (const id of this.pendingMap.keys()) {
      const info = this.getInfo(id);
      if (info) result[id] = info;
    }
    return result;
  }
  async triggerImmediately(characterId, fallbackExecute) {
    if (this.activeExecutions.has(characterId)) {
      return await this.activeExecutions.get(characterId);
    }
    const pending = this.pendingMap.get(characterId);
    let executeFn = fallbackExecute;
    if (pending) {
      clearTimeout(pending.timer);
      executeFn = pending.onExecute;
      this.pendingMap.delete(characterId);
    }
    if (executeFn) {
      const promise = (async () => {
        try {
          return await executeFn();
        } catch (err) {
          console.error(`[ReplyScheduler] triggerImmediately execution error for ${characterId}:`, err);
          throw err;
        } finally {
          this.activeExecutions.delete(characterId);
        }
      })();
      this.activeExecutions.set(characterId, promise);
      return await promise;
    }
    return null;
  }
  cancel(characterId) {
    const pending = this.pendingMap.get(characterId);
    if (pending) {
      clearTimeout(pending.timer);
      this.pendingMap.delete(characterId);
    }
  }
};
var replyScheduler = new ReplyScheduler();

// server/src/auth.ts
import crypto from "crypto";
var AUTH_SECRET = process.env.AUTH_SECRET || process.env.GEMINI_API_KEY || "onlyher-local-dev-secret-change-in-prod";
var TOKEN_TTL_MS = 1e3 * 60 * 60 * 24 * 30;
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}
function verifyPassword(password, storedHash) {
  const [salt, key] = (storedHash || "").split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}
function signToken(userId) {
  const payload = Buffer.from(JSON.stringify({ sub: userId, exp: Date.now() + TOKEN_TTL_MS })).toString("base64url");
  const sig = crypto.createHmac("sha256", AUTH_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}
function verifyToken(token) {
  try {
    const [payload, sig] = token.split(".");
    if (!payload || !sig) return null;
    const expected = crypto.createHmac("sha256", AUTH_SECRET).update(payload).digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!decoded.sub || decoded.exp && Date.now() > decoded.exp) return null;
    return String(decoded.sub);
  } catch {
    return null;
  }
}
function resolveRequestUserId(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    const userId = verifyToken(token);
    if (userId) return userId;
  }
  const clientId = req.headers["x-client-id"];
  if (typeof clientId === "string" && clientId.trim().length > 4 && clientId.trim().length < 80) {
    return `guest-${clientId.trim().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  }
  return "user-default";
}
function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || "unknown";
}
var rateBuckets = /* @__PURE__ */ new Map();
var dailyQuotaMap = /* @__PURE__ */ new Map();
function checkRateLimit(key, maxRequests, windowMs) {
  const now = Date.now();
  const cutoff = now - windowMs;
  const timestamps = (rateBuckets.get(key) || []).filter((t) => t > cutoff);
  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1e3));
    return { allowed: false, retryAfterSec };
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}
function checkDailyQuota(key, maxPerDay) {
  const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const current = dailyQuotaMap.get(key);
  if (!current || current.day !== today) {
    dailyQuotaMap.set(key, { day: today, count: 1 });
    return { allowed: true, remaining: maxPerDay - 1 };
  }
  if (current.count >= maxPerDay) {
    return { allowed: false, remaining: 0 };
  }
  current.count += 1;
  return { allowed: true, remaining: maxPerDay - current.count };
}

// server/src/index.ts
var __filename2 = fileURLToPath2(import.meta.url);
var __dirname2 = path2.dirname(__filename2);
dotenv.config();
dotenv.config({ path: path2.join(__dirname2, "..", ".env") });
dotenv.config({ path: path2.join(__dirname2, "..", "..", ".env") });
var app = express();
var server = http.createServer(app);
var PORT = process.env.PORT || 5e3;
app.use(cors());
app.use(express.json({ limit: "15mb" }));
app.use((req, res, next) => {
  const queryUrl = req.query?.__url || req.query?.path;
  const forwardedUri = req.headers["x-forwarded-uri"];
  const vercelOriginalUrl = req.headers["x-vercel-original-url"];
  const matchedPath = req.headers["x-matched-path"];
  const validMatchedPath = matchedPath && !matchedPath.endsWith("index.js") && !matchedPath.endsWith("index") ? matchedPath : null;
  const resolvedPath = queryUrl || forwardedUri || vercelOriginalUrl || validMatchedPath;
  if (resolvedPath && resolvedPath.startsWith("/api")) {
    const queryIndex = req.url.indexOf("?");
    const queryString = queryIndex !== -1 ? req.url.slice(queryIndex) : "";
    req.url = resolvedPath + queryString;
  }
  next();
});
app.use("/api", (req, res, next) => {
  const ip = getClientIp(req);
  const { allowed, retryAfterSec } = checkRateLimit(`global:${ip}`, 120, 6e4);
  if (!allowed) {
    res.setHeader("Retry-After", String(retryAfterSec));
    return res.status(429).json({ error: "RATE_LIMITED", message: `Too many requests. Please wait ${retryAfterSec}s.` });
  }
  next();
});
app.get("/api", (req, res) => {
  res.json({
    status: "ok",
    message: "OnlyHer AI Companion API running",
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
});
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: (/* @__PURE__ */ new Date()).toISOString() });
});
app.post("/api/auth/signup", async (req, res) => {
  try {
    const { email, password, name, handle } = req.body || {};
    if (!email || !password || String(password).length < 6) {
      return res.status(400).json({ error: "Valid email and password (min 6 characters) are required." });
    }
    const existing = await db.getUserByEmail(String(email));
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists. Please log in." });
    }
    const cleanName = String(name || email.split("@")[0] || "Member").trim();
    const cleanHandle = String(handle || cleanName.toLowerCase().replace(/[^a-z0-9_]/g, "")).replace(/^@/, "") || "member";
    const user = await db.createUser({
      email: String(email).trim().toLowerCase(),
      name: cleanName,
      handle: cleanHandle,
      avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80",
      password_hash: hashPassword(String(password)),
      preferences: { theme: "dark", sound_enabled: true, proactive_enabled: true }
    });
    const token = signToken(user.id);
    const { password_hash: _, ...safeUser } = user;
    res.status(201).json({ user: safeUser, token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post("/api/auth/google", async (req, res) => {
  try {
    const { credential } = req.body || {};
    if (!credential || typeof credential !== "string") {
      return res.status(400).json({ error: "Google ID token credential is required." });
    }
    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    if (!verifyRes.ok) {
      return res.status(401).json({ error: "Invalid or expired Google sign-in token." });
    }
    const payload = await verifyRes.json();
    const expectedClientId = (process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || "").trim();
    if (expectedClientId && payload.aud !== expectedClientId) {
      return res.status(401).json({ error: "Google token audience mismatch." });
    }
    if (!payload.email || payload.email_verified !== "true") {
      return res.status(401).json({ error: "A verified Google email address is required." });
    }
    const email = String(payload.email).trim().toLowerCase();
    let user = await db.getUserByEmail(email);
    let isNewUser = false;
    if (!user) {
      isNewUser = true;
      const cleanName = String(payload.name || email.split("@")[0] || "Member").trim();
      const baseHandle = cleanName.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 18) || "member";
      user = await db.createUser({
        email,
        name: cleanName,
        handle: baseHandle,
        avatar: payload.picture || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80",
        password_hash: `google:${payload.sub || ""}`,
        preferences: { theme: "dark", sound_enabled: true, proactive_enabled: true }
      });
    }
    const token = signToken(user.id);
    const { password_hash: _, ...safeUser } = user;
    res.status(isNewUser ? 201 : 200).json({ user: safeUser, token, isNewUser });
  } catch (err) {
    res.status(500).json({ error: err.message || "Google authentication failed." });
  }
});
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }
    const user = await db.getUserByEmail(String(email));
    if (!user || !user.password_hash || !verifyPassword(String(password), user.password_hash)) {
      return res.status(401).json({ error: "Invalid email or password." });
    }
    const token = signToken(user.id);
    const { password_hash: _, ...safeUser } = user;
    res.json({ user: safeUser, token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.get("/api/auth/me", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    const userId = verifyToken(authHeader.slice(7).trim());
    if (!userId) return res.status(401).json({ error: "Invalid or expired session" });
    const user = await db.getUserById(userId);
    if (!user) return res.status(404).json({ error: "User not found" });
    const { password_hash: _, ...safeUser } = user;
    res.json({ user: safeUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.get("/api/settings", async (req, res) => {
  try {
    const userId = resolveRequestUserId(req);
    const settings = await db.getSettings(userId);
    const maskedKey = settings.apiKey ? `${settings.apiKey.slice(0, 4)}\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022${settings.apiKey.slice(-4)}` : "";
    res.json({
      ...settings,
      apiKey: maskedKey,
      hasApiKey: Boolean(settings.apiKey && settings.apiKey.trim().length > 0)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post("/api/settings", async (req, res) => {
  try {
    const userId = resolveRequestUserId(req);
    const { apiKey, apiProvider, model, soundEnabled, theme, proactiveMessages, realisticDelays } = req.body;
    const updates = {};
    if (apiKey !== void 0 && !apiKey.includes("\u2022\u2022\u2022\u2022")) {
      updates.apiKey = apiKey.trim();
    }
    if (apiProvider !== void 0) updates.apiProvider = apiProvider;
    if (model !== void 0) updates.model = model;
    if (soundEnabled !== void 0) updates.soundEnabled = soundEnabled;
    if (theme !== void 0) updates.theme = theme;
    if (proactiveMessages !== void 0) updates.proactiveMessages = proactiveMessages;
    if (realisticDelays !== void 0) updates.realisticDelays = realisticDelays;
    const updated = await db.updateSettings(updates, userId);
    res.json({
      ...updated,
      apiKey: updated.apiKey ? `${updated.apiKey.slice(0, 4)}\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022${updated.apiKey.slice(-4)}` : "",
      hasApiKey: Boolean(updated.apiKey && updated.apiKey.trim().length > 0)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post("/api/settings/test-key", async (req, res) => {
  try {
    const userId = resolveRequestUserId(req);
    const { apiKey, apiProvider } = req.body;
    let keyToTest = apiKey;
    if (!keyToTest || keyToTest.includes("\u2022\u2022\u2022\u2022")) {
      const current = await db.getSettings(userId);
      keyToTest = current.apiKey;
    }
    const result = await aiService.testApiKey(keyToTest, apiProvider || "gemini");
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});
app.get("/api/characters", async (req, res) => {
  try {
    const userId = resolveRequestUserId(req);
    const characters = await db.getCharacters(userId);
    res.json(characters);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.get("/api/characters/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const character = await db.getCharacterById(id);
    if (!character) {
      return res.status(404).json({ error: "Character not found" });
    }
    res.json(character);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post("/api/characters", async (req, res) => {
  try {
    const {
      name,
      handle,
      age,
      avatar,
      introduction,
      backstory,
      appearance,
      personality,
      behaviour_settings,
      communication_preferences
    } = req.body;
    if (!name || !avatar) {
      return res.status(400).json({ error: "Name and avatar are required." });
    }
    const parsedAge = Number(age) || 22;
    if (parsedAge < 18) {
      return res.status(400).json({ error: "Character age must be 18 or above." });
    }
    const computedHandle = handle ? String(handle).replace(/^@/, "").trim() : name.trim().toLowerCase().replace(/[^a-z0-9]/g, "_") || "companion";
    const cleanAvatar = String(avatar).trim() || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80";
    const userId = resolveRequestUserId(req);
    const newChar = await db.createCharacter({
      user_id: userId,
      name: name.trim(),
      handle: computedHandle,
      has_story: true,
      age: parsedAge,
      avatar: cleanAvatar,
      introduction: introduction || `Hey there! I'm ${name.trim()}. So excited to chat with you! \u2728`,
      backstory: backstory || `${name.trim()} is an engaging and expressive companion who enjoys having meaningful conversations.`,
      appearance: appearance || {
        hairColor: "Brown",
        hairstyle: "Wavy",
        eyeColor: "Hazel",
        clothingStyle: "Casual chic",
        overallAppearance: "Charming and expressive"
      },
      personality: Array.isArray(personality) && personality.length > 0 ? personality : ["Caring and affectionate", "Funny and playful"],
      behaviour_settings: behaviour_settings || {
        affection: 75,
        romantic: 65,
        humour: 70,
        jealousy: 30,
        talkativeness: 75,
        expressiveness: 80,
        playfulness: 75
      },
      communication_preferences: communication_preferences || {
        language: "English",
        formality: "Casual",
        replyLength: "Balanced",
        useEmojis: true
      },
      relationship_level: 1,
      relationship_title: "Acquaintance",
      xp: 0,
      proactive_enabled: true,
      is_online: true,
      custom_status: "online and thinking of you \u2728"
    });
    try {
      await db.addMessage({
        character_id: newChar.id,
        user_id: "user-default",
        sender: "girlfriend",
        message: newChar.introduction,
        status: "read"
      });
    } catch (msgErr) {
      console.warn("Initial greeting message failed to write to db:", msgErr);
    }
    res.status(201).json(newChar);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.put("/api/characters/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const updated = await db.updateCharacter(id, req.body);
    if (!updated) {
      return res.status(404).json({ error: "Character not found" });
    }
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.delete("/api/characters/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const success = await db.deleteCharacter(id);
    if (!success) {
      return res.status(404).json({ error: "Character not found" });
    }
    res.json({ success: true, message: "Character and all associated data deleted." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.get("/api/characters/:id/messages", async (req, res) => {
  try {
    const id = req.params.id;
    await replyScheduler.checkAndExecutePending(id);
    const messages = await db.getMessages(id);
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
async function generateAndSaveCompanionReply(characterId, mediaUrl, fallbackCharacter, fallbackHistory, userId) {
  let character = await db.getCharacterById(characterId);
  if (!character && fallbackCharacter) {
    character = await db.upsertCharacter(fallbackCharacter);
  }
  if (!character) throw new Error("Character not found");
  const [memories, dbHistory, settings] = await Promise.all([
    db.getMemories(characterId),
    db.getMessages(characterId),
    db.getSettings(userId || character.user_id)
  ]);
  const history = dbHistory.length > 0 ? dbHistory : Array.isArray(fallbackHistory) ? fallbackHistory : [];
  const lastMsg = history[history.length - 1];
  if (lastMsg && lastMsg.sender === "girlfriend") {
    return {
      aiMessage: lastMsg
    };
  }
  const userMsgs = history.filter((m) => m.sender === "user");
  const latestUser = userMsgs[userMsgs.length - 1];
  const promptText = latestUser?.message || "Hey there!";
  const aiResponse = await aiService.generateReply(
    character,
    memories,
    history,
    promptText,
    settings,
    mediaUrl
  );
  const girlfriendMsg = await db.addMessage({
    character_id: characterId,
    user_id: "user-default",
    sender: "girlfriend",
    message: aiResponse.reply,
    status: "read"
  });
  let newMemoryRecord;
  if (aiResponse.extractedMemory) {
    newMemoryRecord = await db.addMemory({
      character_id: characterId,
      category: aiResponse.extractedMemory.category,
      memory_content: aiResponse.extractedMemory.memory_content,
      importance: aiResponse.extractedMemory.importance
    });
  }
  const relationshipUpdate = await db.recordConversationXP(characterId, 30);
  return {
    aiMessage: girlfriendMsg,
    newMemory: newMemoryRecord,
    relationshipUpdate
  };
}
app.post("/api/characters/:id/messages", async (req, res) => {
  try {
    const userId = resolveRequestUserId(req);
    const ip = getClientIp(req);
    const msgLimit = checkRateLimit(`msg:${userId}:${ip}`, 25, 6e4);
    if (!msgLimit.allowed) {
      return res.status(429).json({
        error: "RATE_LIMITED",
        message: `Slow down a little! Please wait ${msgLimit.retryAfterSec}s before sending another message.`
      });
    }
    const characterId = req.params.id;
    const { message, media_url, media_type, clientHour, forceInstant, character: bodyCharacter, history: bodyHistory } = req.body;
    if (!message && !media_url) {
      return res.status(400).json({ error: "Message text or media is required" });
    }
    let character = await db.getCharacterById(characterId);
    if (!character && bodyCharacter) {
      character = await db.upsertCharacter({ ...bodyCharacter, id: characterId, user_id: userId });
    }
    if (!character) {
      return res.status(404).json({ error: "Character not found" });
    }
    const settings = await db.getSettings(userId);
    if (!settings.apiKey || settings.apiKey === process.env.GEMINI_API_KEY) {
      const quota = checkDailyQuota(`daily:${userId}:${ip}`, 100);
      if (!quota.allowed) {
        return res.status(429).json({
          error: "DAILY_QUOTA_EXCEEDED",
          message: "Daily free message limit reached (100/day). Add your own Gemini API key in Settings for unlimited chats!"
        });
      }
    }
    const userMsg = await db.addMessage({
      character_id: characterId,
      user_id: userId,
      sender: "user",
      message: message || (media_type === "image" ? "\u{1F4F7} [Photo]" : "\u{1F3B5} [Voice Note]"),
      media_url,
      media_type,
      status: "delivered"
    });
    const isServerless = Boolean(process.env.VERCEL);
    const useRealisticDelays = settings.realisticDelays !== false && !forceInstant;
    if (!useRealisticDelays) {
      try {
        const replyResult = await generateAndSaveCompanionReply(characterId, media_url, character, bodyHistory, userId);
        await db.updateMessageStatus(userMsg.id, "read");
        return res.json({
          userMessage: userMsg,
          ...replyResult
        });
      } catch (aiErr) {
        if (aiErr.code === "NO_API_KEY") {
          return res.status(400).json({
            error: "NO_API_KEY",
            message: aiErr.message,
            userMessage: userMsg
          });
        }
        if (aiErr.code === "INVALID_API_KEY") {
          return res.status(401).json({
            error: "INVALID_API_KEY",
            message: aiErr.message,
            userMessage: userMsg
          });
        }
        return res.status(500).json({
          error: "AI_ERROR",
          message: aiErr.message || "Failed to generate AI companion response.",
          userMessage: userMsg
        });
      }
    }
    if (isServerless) {
      try {
        const replyResult = await generateAndSaveCompanionReply(characterId, media_url, character, bodyHistory, userId);
        const wordCount2 = (replyResult.aiMessage?.message || "").trim().split(/\s+/).filter(Boolean).length;
        const { delayMs: delayMs2, seenTypingSeconds: seenTypingSeconds2, bucket: bucket2, isNight: isNight2 } = calculateReplyDelay({
          clientHour: typeof clientHour === "number" ? clientHour : void 0,
          realisticDelaysEnabled: true,
          wordCount: wordCount2
        });
        return res.json({
          userMessage: userMsg,
          deferredReply: {
            ...replyResult,
            delayMs: delayMs2,
            seenTypingSeconds: seenTypingSeconds2,
            bucket: bucket2,
            isNight: isNight2
          }
        });
      } catch (aiErr) {
        if (aiErr.code === "NO_API_KEY") {
          return res.status(400).json({ error: "NO_API_KEY", message: aiErr.message, userMessage: userMsg });
        }
        if (aiErr.code === "INVALID_API_KEY") {
          return res.status(401).json({ error: "INVALID_API_KEY", message: aiErr.message, userMessage: userMsg });
        }
        return res.status(500).json({ error: "AI_ERROR", message: aiErr.message || "Failed to generate AI companion response.", userMessage: userMsg });
      }
    }
    const [memories, history] = await Promise.all([
      db.getMemories(characterId),
      db.getMessages(characterId)
    ]);
    let aiResponse;
    try {
      aiResponse = await aiService.generateReply(
        character,
        memories,
        history,
        userMsg.message,
        settings,
        media_url
      );
    } catch (aiErr) {
      if (aiErr.code === "NO_API_KEY") {
        return res.status(400).json({
          error: "NO_API_KEY",
          message: aiErr.message,
          userMessage: userMsg
        });
      }
      if (aiErr.code === "INVALID_API_KEY") {
        return res.status(401).json({
          error: "INVALID_API_KEY",
          message: aiErr.message,
          userMessage: userMsg
        });
      }
      return res.status(500).json({
        error: "AI_ERROR",
        message: aiErr.message || "Failed to generate AI companion response.",
        userMessage: userMsg
      });
    }
    const wordCount = aiResponse.reply.trim().split(/\s+/).filter(Boolean).length;
    const { delayMs, seenTypingSeconds, bucket, isNight, description } = calculateReplyDelay({
      clientHour: typeof clientHour === "number" ? clientHour : void 0,
      realisticDelaysEnabled: useRealisticDelays,
      wordCount
    });
    console.log(`[Realistic Delay] ${character.name}: reply scheduled in ${Math.round(delayMs / 1e3)}s (${description})`);
    const pendingReply = replyScheduler.scheduleReply(
      characterId,
      delayMs,
      seenTypingSeconds,
      bucket,
      isNight,
      async () => {
        try {
          const girlfriendMsg = await db.addMessage({
            character_id: characterId,
            user_id: "user-default",
            sender: "girlfriend",
            message: aiResponse.reply,
            status: "read"
          });
          await db.updateMessageStatus(userMsg.id, "read");
          let newMemoryRecord;
          if (aiResponse.extractedMemory) {
            newMemoryRecord = await db.addMemory({
              character_id: characterId,
              category: aiResponse.extractedMemory.category,
              memory_content: aiResponse.extractedMemory.memory_content,
              importance: aiResponse.extractedMemory.importance
            });
          }
          const relationshipUpdate = await db.recordConversationXP(characterId, 30);
          console.log(`[Realistic Delay] ${character.name}: scheduled reply delivered (${wordCount} words, typed ${seenTypingSeconds}s).`);
          return {
            aiMessage: girlfriendMsg,
            newMemory: newMemoryRecord,
            relationshipUpdate
          };
        } catch (err) {
          console.error(`[Realistic Delay] Error saving scheduled reply for ${character.name}:`, err.message || err);
        }
      }
    );
    return res.json({
      userMessage: userMsg,
      pendingReply
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.get("/api/characters/:id/reply-status", async (req, res) => {
  const characterId = req.params.id;
  await replyScheduler.checkAndExecutePending(characterId);
  const pendingReply = replyScheduler.getInfo(characterId);
  res.json({ pendingReply });
});
app.post("/api/characters/:id/skip-delay", async (req, res) => {
  try {
    const characterId = req.params.id;
    const { character: bodyCharacter, history: bodyHistory } = req.body || {};
    if (bodyCharacter) {
      await db.upsertCharacter({ ...bodyCharacter, id: characterId });
    }
    const result = await replyScheduler.triggerImmediately(
      characterId,
      () => generateAndSaveCompanionReply(characterId, void 0, bodyCharacter, bodyHistory)
    );
    res.json(result || { success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.get("/api/pending-replies", (req, res) => {
  res.json(replyScheduler.getAllPending());
});
app.delete("/api/characters/:id/messages", async (req, res) => {
  try {
    const id = req.params.id;
    await db.clearMessages(id);
    res.json({ success: true, message: "Chat history cleared." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post("/api/characters/:id/messages/:messageId/like", async (req, res) => {
  try {
    const messageId = req.params.messageId;
    const updated = await db.toggleMessageLike(messageId);
    if (!updated) {
      return res.status(404).json({ error: "Message not found" });
    }
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.get("/api/characters/:id/memories", async (req, res) => {
  try {
    const id = req.params.id;
    const memories = await db.getMemories(id);
    res.json(memories);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post("/api/characters/:id/memories", async (req, res) => {
  try {
    const id = req.params.id;
    const { memory_content, category, importance } = req.body;
    if (!memory_content) {
      return res.status(400).json({ error: "Memory content is required" });
    }
    const mem = await db.addMemory({
      character_id: id,
      memory_content: memory_content.trim(),
      category: category || "general",
      importance: Number(importance) || 3
    });
    res.status(201).json(mem);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.put("/api/characters/:id/memories/:memoryId", async (req, res) => {
  try {
    const memoryId = req.params.memoryId;
    const updated = await db.updateMemory(memoryId, req.body);
    if (!updated) {
      return res.status(404).json({ error: "Memory not found" });
    }
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.delete("/api/characters/:id/memories/:memoryId", async (req, res) => {
  try {
    const memoryId = req.params.memoryId;
    const success = await db.deleteMemory(memoryId);
    if (!success) {
      return res.status(404).json({ error: "Memory not found" });
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post("/api/characters/:id/proactive", async (req, res) => {
  try {
    const userId = resolveRequestUserId(req);
    const characterId = req.params.id;
    const { character: bodyCharacter } = req.body || {};
    let character = await db.getCharacterById(characterId);
    if (!character && bodyCharacter) {
      character = await db.upsertCharacter({ ...bodyCharacter, id: characterId, user_id: userId });
    }
    if (!character) {
      return res.status(404).json({ error: "Character not found" });
    }
    const [memories, settings] = await Promise.all([
      db.getMemories(characterId),
      db.getSettings(userId)
    ]);
    const text = await aiService.generateProactiveMessage(character, memories, settings);
    const girlfriendMsg = await db.addMessage({
      character_id: characterId,
      user_id: "user-default",
      sender: "girlfriend",
      message: text,
      status: "delivered"
    });
    res.json(girlfriendMsg);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
var clientDist = path2.join(__dirname2, "..", "..", "client", "dist");
if (!process.env.VERCEL) {
  app.use(express.static(clientDist));
  app.use((req, res) => {
    if (req.path.startsWith("/api")) {
      return res.status(404).json({ error: "Endpoint not found" });
    }
    res.sendFile(path2.join(clientDist, "index.html"));
  });
  server.listen(PORT, () => {
    console.log(`\u{1F680} OnlyHer AI Companion running at http://localhost:${PORT}`);
  });
} else {
  app.use((req, res) => {
    res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl || req.url}` });
  });
}
var index_default = app;
export {
  index_default as default
};
