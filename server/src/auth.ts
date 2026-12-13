import crypto from 'crypto';
import { Request } from 'express';

const AUTH_SECRET = process.env.AUTH_SECRET || process.env.GEMINI_API_KEY || 'onlyher-local-dev-secret-change-in-prod';
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = (storedHash || '').split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function signToken(userId: string): string {
  const payload = Buffer.from(JSON.stringify({ sub: userId, exp: Date.now() + TOKEN_TTL_MS })).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyToken(token: string): string | null {
  try {
    const [payload, sig] = token.split('.');
    if (!payload || !sig) return null;
    const expected = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded.sub || (decoded.exp && Date.now() > decoded.exp)) return null;
    return String(decoded.sub);
  } catch {
    return null;
  }
}

/**
 * Resolves the effective userId for isolation:
 * 1. Verified Bearer JWT token
 * 2. Anonymous per-browser x-client-id header
 * 3. Fallback 'user-default'
 */
export function resolveRequestUserId(req: Request): string {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const userId = verifyToken(token);
    if (userId) return userId;
  }

  const clientId = req.headers['x-client-id'];
  if (typeof clientId === 'string' && clientId.trim().length > 4 && clientId.trim().length < 80) {
    return `guest-${clientId.trim().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  }

  return 'user-default';
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

// Sliding-window rate limiter & daily quota tracker
const rateBuckets = new Map<string, number[]>();
const dailyQuotaMap = new Map<string, { day: string; count: number }>();

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const timestamps = (rateBuckets.get(key) || []).filter(t => t > cutoff);
  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    return { allowed: false, retryAfterSec };
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

export function checkDailyQuota(key: string, maxPerDay: number): { allowed: boolean; remaining: number } {
  const today = new Date().toISOString().slice(0, 10);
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
