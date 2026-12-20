/**
 * Shared HTTP response & error helpers for /api/admin/* Pages Functions.
 */

export class HttpError extends Error {
  constructor(status, message, details = undefined) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

export class ConflictError extends HttpError {
  constructor(message = 'The repository changed while saving. Please try again.') {
    super(409, message);
    this.name = 'ConflictError';
  }
}

export const SECURITY_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
  'Pragma': 'no-cache',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
};

export function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...SECURITY_HEADERS,
      ...extraHeaders,
    },
  });
}

export function errorResponse(err) {
  if (err instanceof HttpError) {
    const body = { error: err.message };
    if (err.details && typeof err.details === 'object') {
      Object.assign(body, err.details);
    }
    return jsonResponse(body, err.status);
  }

  console.error('Unhandled admin API error:', err);
  return jsonResponse({ error: 'Internal server error.' }, 500);
}

/**
 * Safely read and parse a JSON request body with an explicit byte limit.
 */
export async function readJsonBody(request, maxBytes) {
  const contentType = request.headers.get('Content-Type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new HttpError(400, 'Expected Content-Type: application/json.');
  }

  const contentLengthHeader = request.headers.get('Content-Length');
  if (contentLengthHeader) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      throw new HttpError(
        413,
        `Request payload is too large (max ${Math.round(maxBytes / (1024 * 1024))} MB).`
      );
    }
  }

  const rawText = await request.text();
  const byteLength = new TextEncoder().encode(rawText).byteLength;
  if (byteLength > maxBytes) {
    throw new HttpError(
      413,
      `Request payload is too large (max ${Math.round(maxBytes / (1024 * 1024))} MB).`
    );
  }

  if (!rawText.trim()) {
    throw new HttpError(400, 'Request body is empty.');
  }

  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new HttpError(400, 'Request body must be a JSON object.');
    }
    return parsed;
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(400, 'Request body is not valid JSON.');
  }
}
