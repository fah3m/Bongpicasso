/**
 * Middleware applied to every route under /api/admin/*.
 *
 * 1. Verifies required env vars (GITHUB_TOKEN, GITHUB_REPO, GITHUB_BRANCH,
 *    ADMIN_PASSWORD, SESSION_SECRET) without revealing values.
 * 2. Enforces same-origin CSRF check on mutating requests.
 * 3. Runs Cloudflare Access JWT check only when ACCESS_TEAM_DOMAIN or
 *    ACCESS_AUD is configured (optional in password-only mode).
 * 4. Requires a valid signed password session cookie on every route except
 *    POST /api/admin/login and POST /api/admin/logout.
 */

import { verifyAdminAccess } from './_auth.js';
import { SECURITY_HEADERS, errorResponse } from './_http.js';
import { assertRequiredEnv, assertSameOrigin, verifySessionCookie } from './_session.js';

const PUBLIC_AUTH_PATHS = new Set(['/api/admin/login', '/api/admin/logout']);

function applySecurityHeaders(response) {
  const nextHeaders = new Headers(response.headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    nextHeaders.set(key, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: nextHeaders,
  });
}

export async function onRequest(context) {
  try {
    assertRequiredEnv(context.env);
    assertSameOrigin(context.request);

    const access = await verifyAdminAccess(context.request, context.env);
    context.data.accessEnabled = access.enabled;
    context.data.adminEmail = access.email;
    context.data.accessClaims = access.payload;

    const pathname = new URL(context.request.url).pathname.replace(/\/+$/, '');
    if (!PUBLIC_AUTH_PATHS.has(pathname)) {
      context.data.session = await verifySessionCookie(context.request, context.env);
    }

    const response = await context.next();
    return applySecurityHeaders(response);
  } catch (err) {
    return errorResponse(err);
  }
}
