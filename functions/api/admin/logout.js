/**
 * POST /api/admin/logout
 * Clears the signed admin session cookie.
 */

import { jsonResponse } from './_http.js';
import { clearSessionCookie } from './_session.js';

export async function onRequestPost(context) {
  return jsonResponse(
    { ok: true },
    200,
    { 'Set-Cookie': clearSessionCookie(context.request) }
  );
}
