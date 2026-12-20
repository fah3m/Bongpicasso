/**
 * Cloudflare Access JWT verification using the Web Crypto API.
 *
 * Validates:
 *  - Presence & format of Cf-Access-Jwt-Assertion header
 *  - Strict RS256 algorithm pinning
 *  - Signature against the team's JWKS (/cdn-cgi/access/certs)
 *  - Issuer (iss) matches normalized ACCESS_TEAM_DOMAIN
 *  - Audience (aud) includes ACCESS_AUD
 *  - Expiration (exp) required & in the future; nbf/iat sanity checks
 *  - Email claim matches any entry in comma-separated ADMIN_EMAILS (case-insensitive, constant-time)
 */

import { HttpError } from './_http.js';

const JWKS_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const CLOCK_SKEW_SECONDS = 60;

// In-memory JWKS cache keyed by normalized team domain origin.
const jwksCache = new Map();

/**
 * Normalize and strictly validate the Cloudflare Access team domain so certs
 * can never be fetched from an untrusted or arbitrary origin.
 *
 * Accepts either:
 *  - "my-team"
 *  - "my-team.cloudflareaccess.com"
 *  - "https://my-team.cloudflareaccess.com"
 */
export function normalizeTeamDomain(raw) {
  if (typeof raw !== 'string') return null;
  let value = raw.trim().replace(/\/+$/, '');
  if (!value) return null;

  if (!value.includes('://')) {
    if (!value.includes('.')) {
      value = `https://${value}.cloudflareaccess.com`;
    } else {
      value = `https://${value}`;
    }
  }

  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password || parsed.port) return null;
  if (parsed.pathname !== '/' && parsed.pathname !== '') return null;
  if (parsed.search || parsed.hash) return null;

  const host = parsed.hostname.toLowerCase();
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.cloudflareaccess\.com$/.test(host)) {
    return null;
  }

  return `https://${host}`;
}

function base64UrlToBytes(input) {
  if (typeof input !== 'string' || !/^[A-Za-z0-9\-_]+$/.test(input)) {
    throw new HttpError(401, 'Invalid access token encoding.');
  }

  let base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (base64.length % 4)) % 4;
  if (padLen === 3) {
    throw new HttpError(401, 'Invalid access token length.');
  }
  base64 += '='.repeat(padLen);

  let binary;
  try {
    binary = atob(base64);
  } catch {
    throw new HttpError(401, 'Invalid access token base64 payload.');
  }

  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeJwtJson(segment) {
  const bytes = base64UrlToBytes(segment);
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  try {
    const obj = JSON.parse(text);
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
      throw new Error('Not an object');
    }
    return obj;
  } catch {
    throw new HttpError(401, 'Invalid access token JSON.');
  }
}

function timingSafeEqualString(a, b) {
  const encoder = new TextEncoder();
  const bufA = encoder.encode(a);
  const bufB = encoder.encode(b);
  const maxLen = Math.max(bufA.length, bufB.length);
  let diff = bufA.length ^ bufB.length;
  for (let i = 0; i < maxLen; i += 1) {
    diff |= (bufA[i] ?? 0) ^ (bufB[i] ?? 0);
  }
  return diff === 0;
}

async function fetchJwks(teamDomain, forceRefresh = false) {
  const now = Date.now();
  const cached = jwksCache.get(teamDomain);
  if (!forceRefresh && cached && cached.expiresAt > now) {
    return cached.keys;
  }

  const certsUrl = `${teamDomain}/cdn-cgi/access/certs`;
  const response = await fetch(certsUrl, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new HttpError(502, 'Unable to fetch Cloudflare Access certificates.');
  }

  const data = await response.json();
  if (!data || !Array.isArray(data.keys) || data.keys.length === 0) {
    throw new HttpError(502, 'Cloudflare Access certificates response is invalid.');
  }

  jwksCache.set(teamDomain, {
    keys: data.keys,
    expiresAt: now + JWKS_CACHE_TTL_MS,
  });

  return data.keys;
}

async function findMatchingJwk(teamDomain, kid) {
  let keys = await fetchJwks(teamDomain, false);
  let match = keys.find(
    (k) =>
      k &&
      k.kid === kid &&
      k.kty === 'RSA' &&
      (!k.alg || k.alg === 'RS256') &&
      (!k.use || k.use === 'sig')
  );

  // Key rotation fallback: refresh once if kid was not found in cached JWKS.
  if (!match) {
    keys = await fetchJwks(teamDomain, true);
    match = keys.find(
      (k) =>
        k &&
        k.kid === kid &&
        k.kty === 'RSA' &&
        (!k.alg || k.alg === 'RS256') &&
        (!k.use || k.use === 'sig')
    );
  }

  return match || null;
}

function parseAdminEmails(raw) {
  if (typeof raw !== 'string') return [];
  return raw
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Check whether Cloudflare Access JWT verification is enabled.
 * Enabled when either ACCESS_TEAM_DOMAIN or ACCESS_AUD is set.
 */
export function isAccessEnabled(env) {
  const rawDomain = typeof env?.ACCESS_TEAM_DOMAIN === 'string' ? env.ACCESS_TEAM_DOMAIN.trim() : '';
  const rawAud = typeof env?.ACCESS_AUD === 'string' ? env.ACCESS_AUD.trim() : '';
  return Boolean(rawDomain || rawAud);
}

/**
 * Verify the incoming request's Cloudflare Access JWT and optional ADMIN_EMAILS allowlist.
 * Skipped when neither ACCESS_TEAM_DOMAIN nor ACCESS_AUD is configured (password-only mode).
 * Throws HttpError(401) for missing/invalid/expired tokens, HttpError(403) for
 * non-matching emails, and HttpError(500) for partial Access configuration.
 *
 * Returns { enabled, email, payload }.
 */
export async function verifyAdminAccess(request, env) {
  if (!isAccessEnabled(env)) {
    return { enabled: false, email: null, payload: null };
  }

  const rawDomain = typeof env?.ACCESS_TEAM_DOMAIN === 'string' ? env.ACCESS_TEAM_DOMAIN.trim() : '';
  const expectedAud = typeof env?.ACCESS_AUD === 'string' ? env.ACCESS_AUD.trim() : '';
  const allowedEmails = parseAdminEmails(env?.ADMIN_EMAILS);

  const missing = [];
  if (!rawDomain) missing.push('ACCESS_TEAM_DOMAIN');
  if (!expectedAud) missing.push('ACCESS_AUD');
  if (missing.length > 0) {
    throw new HttpError(
      500,
      `Missing Cloudflare Access environment variable${missing.length === 1 ? '' : 's'}: ${missing.join(', ')}.`
    );
  }

  const teamDomain = normalizeTeamDomain(rawDomain);
  if (!teamDomain) {
    throw new HttpError(
      500,
      'Invalid ACCESS_TEAM_DOMAIN format. Use https://<team>.cloudflareaccess.com or <team>.'
    );
  }

  const jwt = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!jwt || typeof jwt !== 'string' || !jwt.trim()) {
    throw new HttpError(401, 'Missing Cf-Access-Jwt-Assertion header.');
  }

  const parts = jwt.trim().split('.');
  if (parts.length !== 3) {
    throw new HttpError(401, 'Malformed access token.');
  }

  const [encodedHeader, encodedPayload, encodedSignature] = parts;

  let header;
  let payload;
  try {
    header = decodeJwtJson(encodedHeader);
    payload = decodeJwtJson(encodedPayload);
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(401, 'Invalid access token structure.');
  }

  if (header.alg !== 'RS256') {
    throw new HttpError(401, 'Unsupported access token algorithm.');
  }

  if (typeof header.kid !== 'string' || !header.kid) {
    throw new HttpError(401, 'Access token is missing key identifier.');
  }

  // Validate standard claims before signature lookup.
  const nowSec = Math.floor(Date.now() / 1000);

  if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp) || payload.exp <= nowSec) {
    throw new HttpError(401, 'Access token has expired.');
  }

  if (
    payload.nbf !== undefined &&
    (typeof payload.nbf !== 'number' || !Number.isFinite(payload.nbf) || payload.nbf > nowSec + CLOCK_SKEW_SECONDS)
  ) {
    throw new HttpError(401, 'Access token is not valid yet.');
  }

  if (
    payload.iat !== undefined &&
    (typeof payload.iat !== 'number' || !Number.isFinite(payload.iat) || payload.iat > nowSec + CLOCK_SKEW_SECONDS)
  ) {
    throw new HttpError(401, 'Access token issue time is invalid.');
  }

  const normalizedIss =
    typeof payload.iss === 'string' ? payload.iss.trim().replace(/\/+$/, '') : '';
  if (normalizedIss !== teamDomain) {
    throw new HttpError(401, 'Access token issuer mismatch.');
  }

  const aud = payload.aud;
  const audMatches = Array.isArray(aud)
    ? aud.includes(expectedAud)
    : aud === expectedAud;
  if (!audMatches) {
    throw new HttpError(401, 'Access token audience mismatch.');
  }

  // Verify RS256 signature against Cloudflare Access JWKS.
  const jwk = await findMatchingJwk(teamDomain, header.kid);
  if (!jwk) {
    throw new HttpError(401, 'Access token signing key not recognized.');
  }

  let cryptoKey;
  try {
    cryptoKey = await crypto.subtle.importKey(
      'jwk',
      { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );
  } catch {
    throw new HttpError(401, 'Failed to import access token signing key.');
  }

  const signatureBytes = base64UrlToBytes(encodedSignature);
  const signingInput = new TextEncoder().encode(`${encodedHeader}.${encodedPayload}`);

  const validSignature = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    signatureBytes,
    signingInput
  );

  if (!validSignature) {
    throw new HttpError(401, 'Invalid access token signature.');
  }

  // Enforce optional ADMIN_EMAILS allowlist (check every entry to avoid early-exit timing leaks).
  const tokenEmail =
    typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  if (allowedEmails.length > 0) {
    let isAllowed = false;
    if (tokenEmail) {
      for (const candidate of allowedEmails) {
        if (timingSafeEqualString(tokenEmail, candidate)) {
          isAllowed = true;
        }
      }
    }
    if (!isAllowed) {
      throw new HttpError(403, 'Forbidden: your email is not authorized to access this admin panel.');
    }
  }

  return { enabled: true, email: tokenEmail || null, payload };
}
