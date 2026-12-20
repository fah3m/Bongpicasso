/**
 * POST /api/admin/login
 * Rate-limited password login that sets an HMAC-signed HttpOnly session cookie.
 */

import { HttpError, errorResponse, jsonResponse, readJsonBody } from './_http.js';
import {
  checkLoginRateLimit,
  clearLoginFailures,
  createSessionCookie,
  getClientIp,
  recordLoginFailure,
  verifyPassword,
} from './_session.js';

const MAX_LOGIN_BYTES = 4096;

export async function onRequestPost(context) {
  try {
    const ip = getClientIp(context.request);
    checkLoginRateLimit(ip);

    const body = await readJsonBody(context.request, MAX_LOGIN_BYTES);
    const password = typeof body.password === 'string' ? body.password : '';
    if (!password) {
      throw new HttpError(400, 'Password is required.');
    }

    const ok = await verifyPassword(password, context.env.ADMIN_PASSWORD);
    if (!ok) {
      recordLoginFailure(ip);
      throw new HttpError(401, 'Incorrect password.');
    }

    clearLoginFailures(ip);
    const setCookie = await createSessionCookie(context.request, context.env);
    return jsonResponse(
      { ok: true, adminEmail: context.data?.adminEmail || null },
      200,
      { 'Set-Cookie': setCookie }
    );
  } catch (err) {
    if (err instanceof HttpError && err.status === 429 && err.details?.retryAfterSeconds) {
      return jsonResponse(
        { error: err.message, retryAfterSeconds: err.details.retryAfterSeconds },
        429,
        { 'Retry-After': String(err.details.retryAfterSeconds) }
      );
    }
    return errorResponse(err);
  }
}
