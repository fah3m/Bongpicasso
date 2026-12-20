/**
 * Password-mode session cookie auth, constant-time password checking,
 * in-memory login rate limiting, and CSRF origin checks.
 *
 * Required env vars:
 *  - GITHUB_TOKEN
 *  - GITHUB_REPO
 *  - GITHUB_BRANCH
 *  - ADMIN_PASSWORD
 *  - SESSION_SECRET
 */

import { HttpError } from './_http.js';

export const SESSION_COOKIE_NAME = 'bp_admin_session';
export const SESSION_TTL_SECONDS = 12 * 60 * 60; // 12 hours

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_FAILS_PER_IP = 5;
const MAX_FAILS_GLOBAL = 30;
const MAX_TRACKED_IPS = 2000;

const REQUIRED_ENV_VARS = [
  'GITHUB_TOKEN',
  'GITHUB_REPO',
  'GITHUB_BRANCH',
  'ADMIN_PASSWORD',
  'SESSION_SECRET',
];

const failedByIp = new Map();
let globalFails = [];

export function assertRequiredEnv(env) {
  const missing = REQUIRED_ENV_VARS.filter((name) => {
    const val = env?.[name];
    return typeof val !== 'string' || !val.trim();
  });

  if (missing.length > 0) {
    throw new HttpError(
      500,
      `Missing required environment variable${missing.length === 1 ? '' : 's'}: ${missing.join(', ')}.`
    );
  }
}

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(input) {
  if (typeof input !== 'string' || !/^[A-Za-z0-9\-_]+$/.test(input)) {
    return null;
  }
  let base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (base64.length % 4)) % 4;
  if (padLen === 3) return null;
  base64 += '='.repeat(padLen);

  let binary;
  try {
    binary = atob(base64);
  } catch {
    return null;
  }

  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function timingSafeEqualBytes(a, b) {
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i += 1) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

async function sha256Bytes(text) {
  return new Uint8Array(
    await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(text)))
  );
}

async function importHmacKey(secret) {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

async function computePasswordFingerprint(password, secret) {
  const key = await importHmacKey(secret);
  const sig = new Uint8Array(
    await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`pwd:${password}`))
  );
  return bytesToBase64Url(sig.slice(0, 16));
}

export async function verifyPassword(submitted, expected) {
  if (typeof submitted !== 'string' || typeof expected !== 'string' || !expected) {
    return false;
  }
  const [hashA, hashB] = await Promise.all([
    sha256Bytes(submitted),
    sha256Bytes(expected),
  ]);
  return timingSafeEqualBytes(hashA, hashB);
}

function parseCookies(headerValue) {
  const cookies = {};
  if (!headerValue || typeof headerValue !== 'string') return cookies;
  for (const part of headerValue.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) cookies[key] = val;
  }
  return cookies;
}

function buildCookieHeader(request, value, maxAgeSeconds) {
  const url = new URL(request.url);
  const isHttps = url.protocol === 'https:';
  const parts = [
    `${SESSION_COOKIE_NAME}=${value}`,
    'Path=/api/admin',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export async function createSessionCookie(request, env) {
  const secret = env.SESSION_SECRET.trim();
  const password = env.ADMIN_PASSWORD;
  const nowSec = Math.floor(Date.now() / 1000);
  const nonceBytes = new Uint8Array(16);
  crypto.getRandomValues(nonceBytes);

  const payload = {
    v: 1,
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
    jti: bytesToBase64Url(nonceBytes),
    pf: await computePasswordFingerprint(password, secret),
  };

  const encodedPayload = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const key = await importHmacKey(secret);
  const sig = new Uint8Array(
    await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(encodedPayload))
  );
  const token = `${encodedPayload}.${bytesToBase64Url(sig)}`;
  return buildCookieHeader(request, token, SESSION_TTL_SECONDS);
}

export function clearSessionCookie(request) {
  return buildCookieHeader(request, '', 0);
}

export async function verifySessionCookie(request, env) {
  const cookies = parseCookies(request.headers.get('Cookie'));
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) {
    throw new HttpError(401, 'Authentication required. Please sign in.');
  }

  const dotIdx = token.indexOf('.');
  if (dotIdx === -1 || token.indexOf('.', dotIdx + 1) !== -1) {
    throw new HttpError(401, 'Invalid session. Please sign in again.');
  }

  const encodedPayload = token.slice(0, dotIdx);
  const encodedSig = token.slice(dotIdx + 1);
  const sigBytes = base64UrlToBytes(encodedSig);
  const payloadBytes = base64UrlToBytes(encodedPayload);

  if (!sigBytes || !payloadBytes) {
    throw new HttpError(401, 'Invalid session. Please sign in again.');
  }

  const secret = env.SESSION_SECRET.trim();
  const key = await importHmacKey(secret);
  const expectedSig = new Uint8Array(
    await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(encodedPayload))
  );

  if (!timingSafeEqualBytes(sigBytes, expectedSig)) {
    throw new HttpError(401, 'Invalid session. Please sign in again.');
  }

  let payload;
  try {
    payload = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(payloadBytes));
  } catch {
    throw new HttpError(401, 'Invalid session. Please sign in again.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (
    !payload ||
    payload.v !== 1 ||
    typeof payload.exp !== 'number' ||
    !Number.isFinite(payload.exp) ||
    payload.exp <= nowSec
  ) {
    throw new HttpError(401, 'Session expired. Please sign in again.');
  }

  const expectedPf = await computePasswordFingerprint(env.ADMIN_PASSWORD, secret);
  if (
    typeof payload.pf !== 'string' ||
    !timingSafeEqualBytes(
      new TextEncoder().encode(payload.pf),
      new TextEncoder().encode(expectedPf)
    )
  ) {
    throw new HttpError(401, 'Session expired. Please sign in again.');
  }

  return payload;
}

export function assertSameOrigin(request) {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return;

  const origin = request.headers.get('Origin');
  if (!origin) return;

  const requestOrigin = new URL(request.url).origin;
  if (origin !== requestOrigin) {
    throw new HttpError(403, 'Cross-origin request blocked.');
  }
}

export function getClientIp(request) {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp && cfIp.trim()) return cfIp.trim();
  const fwd = request.headers.get('X-Forwarded-For');
  if (fwd && fwd.trim()) return fwd.split(',')[0].trim();
  return 'unknown';
}

function pruneTimestamps(list, cutoff) {
  return list.filter((ts) => ts > cutoff);
}

export function checkLoginRateLimit(ip) {
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;

  globalFails = pruneTimestamps(globalFails, cutoff);
  if (globalFails.length >= MAX_FAILS_GLOBAL) {
    const retryAfter = Math.max(1, Math.ceil((globalFails[0] + RATE_LIMIT_WINDOW_MS - now) / 1000));
    throw new HttpError(429, 'Too many failed login attempts. Try again later.', {
      retryAfterSeconds: retryAfter,
    });
  }

  const existing = pruneTimestamps(failedByIp.get(ip) || [], cutoff);
  if (existing.length > 0) {
    failedByIp.set(ip, existing);
  } else {
    failedByIp.delete(ip);
  }

  if (existing.length >= MAX_FAILS_PER_IP) {
    const retryAfter = Math.max(1, Math.ceil((existing[0] + RATE_LIMIT_WINDOW_MS - now) / 1000));
    throw new HttpError(
      429,
      `Too many failed login attempts. Please wait ${Math.ceil(retryAfter / 60)} minute(s) and try again.`,
      { retryAfterSeconds: retryAfter }
    );
  }
}

export function recordLoginFailure(ip) {
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;

  if (failedByIp.size >= MAX_TRACKED_IPS && !failedByIp.has(ip)) {
    const firstKey = failedByIp.keys().next().value;
    failedByIp.delete(firstKey);
  }

  const existing = pruneTimestamps(failedByIp.get(ip) || [], cutoff);
  existing.push(now);
  failedByIp.set(ip, existing);

  globalFails = pruneTimestamps(globalFails, cutoff);
  globalFails.push(now);
}

export function clearLoginFailures(ip) {
  failedByIp.delete(ip);
}
