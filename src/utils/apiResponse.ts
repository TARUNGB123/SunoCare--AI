export class GeminiUnavailableError extends Error {
  code: string;
  status: number;

  constructor(message: string, code = 'GEMINI_UNAVAILABLE', status = 503) {
    super(message);
    this.name = 'GeminiUnavailableError';
    this.code = code;
    this.status = status;
  }
}

export function buildApiUrl(endpoint: string, baseUrl?: string): string {
  const normalizedPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const trimmedBase = (baseUrl ?? '').trim().replace(/\/+$/, '');
  if (!trimmedBase) {
    return normalizedPath;
  }
  return `${trimmedBase}${normalizedPath}`;
}

export function looksLikeHtmlResponse(body: string, contentType: string | null): boolean {
  const ct = (contentType ?? '').toLowerCase();
  if (ct.includes('text/html') || ct.includes('application/xhtml+xml')) {
    return true;
  }
  const trimmed = body.trim().toLowerCase();
  return (
    trimmed.startsWith('<!doctype') ||
    trimmed.startsWith('<html') ||
    trimmed.startsWith('<!--')
  );
}

export function parseHttpJsonBody<T>(params: {
  rawBody: string;
  contentType: string | null;
  status: number;
  ok: boolean;
  statusText?: string;
}): T {
  const { rawBody, contentType, status, ok, statusText } = params;
  const ct = (contentType ?? '').toLowerCase();

  if (looksLikeHtmlResponse(rawBody, contentType)) {
    throw new GeminiUnavailableError(
      `Backend API returned an HTML page instead of JSON (HTTP ${status}). The API route may be missing or routed to the frontend fallback. Please verify the SunoCare backend server is running or continue in Demo Mode.`,
      'NON_JSON_HTML_RESPONSE',
      status
    );
  }

  const trimmed = rawBody.trim();
  const isJsonContentType =
    ct.includes('application/json') || ct.includes('+json');

  if (!isJsonContentType && !trimmed.startsWith('{') && !trimmed.startsWith('[')) {
    throw new GeminiUnavailableError(
      `Backend API returned an unexpected non-JSON response (HTTP ${status}${statusText ? ` ${statusText}` : ''}). Please try again or continue in Demo Mode.`,
      'NON_JSON_RESPONSE',
      status
    );
  }

  if (!trimmed) {
    throw new GeminiUnavailableError(
      `Backend API returned an empty response (HTTP ${status}). Please try again or continue in Demo Mode.`,
      'EMPTY_RESPONSE',
      status
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new GeminiUnavailableError(
      `Backend API returned malformed JSON (HTTP ${status}). Please try again or continue in Demo Mode.`,
      'INVALID_JSON_RESPONSE',
      status
    );
  }

  if (!ok) {
    const errRecord =
      typeof parsed === 'object' && parsed !== null
        ? (parsed as { error?: unknown; code?: unknown; message?: unknown })
        : {};
    const rawErrorText =
      typeof errRecord.error === 'string'
        ? errRecord.error
        : typeof errRecord.message === 'string'
        ? errRecord.message
        : `Request failed with status ${status}.`;
    const cleanErrorText = rawErrorText.trim().startsWith('{')
      ? `AI service error (HTTP ${status}). Please try again or continue in Demo Mode.`
      : rawErrorText;
    const code =
      typeof errRecord.code === 'string' && errRecord.code
        ? errRecord.code
        : status === 429
        ? 'QUOTA_EXCEEDED'
        : status === 401 || status === 403
        ? 'API_KEY_INVALID'
        : 'GEMINI_ERROR';
    throw new GeminiUnavailableError(cleanErrorText, code, status);
  }

  return parsed as T;
}
