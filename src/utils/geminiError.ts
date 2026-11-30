export type BackendErrorCode =
  | 'BAD_REQUEST'
  | 'EMPTY_TRANSCRIPT'
  | 'EMPTY_UTTERANCE'
  | 'INVALID_JSON'
  | 'API_ROUTE_NOT_FOUND'
  | 'API_KEY_INVALID'
  | 'QUOTA_EXCEEDED'
  | 'MODEL_NOT_FOUND'
  | 'GEMINI_UNAVAILABLE'
  | 'INVALID_AI_RESPONSE'
  | 'GEMINI_ERROR'
  | 'INTERNAL_ERROR';

export interface ClassifiedApiError {
  httpStatus: number;
  code: BackendErrorCode;
  message: string;
}

function tryExtractNestedError(rawMessage: string): {
  nestedCode?: number;
  nestedStatus?: string;
  nestedMessage?: string;
} {
  const trimmed = rawMessage.trim();
  const jsonStart = trimmed.indexOf('{');
  if (jsonStart === -1) return {};
  try {
    const parsed = JSON.parse(trimmed.slice(jsonStart)) as {
      error?: { code?: number; status?: string; message?: string };
      code?: number;
      status?: string;
      message?: string;
    };
    const errObj = parsed.error ?? parsed;
    return {
      nestedCode: typeof errObj.code === 'number' ? errObj.code : undefined,
      nestedStatus: typeof errObj.status === 'string' ? errObj.status : undefined,
      nestedMessage: typeof errObj.message === 'string' ? errObj.message : undefined,
    };
  } catch {
    return {};
  }
}

export function classifyGeminiError(err: unknown): ClassifiedApiError {
  const rawMessage = err instanceof Error ? err.message : String(err ?? '');
  const statusFromErr =
    typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status?: unknown }).status === 'number'
      ? (err as { status: number }).status
      : undefined;

  const { nestedCode, nestedStatus, nestedMessage } = tryExtractNestedError(rawMessage);
  const effectiveStatus = nestedCode ?? statusFromErr;
  const upperStatus = (nestedStatus ?? '').toUpperCase();
  const combinedLower = `${rawMessage} ${nestedMessage ?? ''}`.toLowerCase();

  if (
    effectiveStatus === 401 ||
    effectiveStatus === 403 ||
    upperStatus === 'UNAUTHENTICATED' ||
    upperStatus === 'PERMISSION_DENIED' ||
    combinedLower.includes('api_key_invalid') ||
    combinedLower.includes('api key not valid') ||
    combinedLower.includes('invalid api key') ||
    combinedLower.includes('api key expired')
  ) {
    return {
      httpStatus: effectiveStatus === 403 ? 403 : 401,
      code: 'API_KEY_INVALID',
      message:
        'Gemini API key is invalid or unauthorized on the server. Please verify GEMINI_API_KEY in Settings > Secrets, or continue in Demo Mode.',
    };
  }

  if (
    effectiveStatus === 429 ||
    upperStatus === 'RESOURCE_EXHAUSTED' ||
    combinedLower.includes('quota') ||
    combinedLower.includes('rate limit') ||
    combinedLower.includes('resource_exhausted')
  ) {
    return {
      httpStatus: 429,
      code: 'QUOTA_EXCEEDED',
      message:
        'Gemini API quota exceeded. Please try again later, check your API plan and limits, or continue in Demo Mode.',
    };
  }

  if (
    effectiveStatus === 404 ||
    upperStatus === 'NOT_FOUND' ||
    combinedLower.includes('model not found') ||
    combinedLower.includes('is not found for api version')
  ) {
    return {
      httpStatus: 404,
      code: 'MODEL_NOT_FOUND',
      message:
        'The configured AI model is unavailable or unsupported. Please check the server model configuration.',
    };
  }

  if (
    effectiveStatus === 503 ||
    upperStatus === 'UNAVAILABLE' ||
    combinedLower.includes('high demand') ||
    combinedLower.includes('temporarily unavailable')
  ) {
    return {
      httpStatus: 503,
      code: 'GEMINI_UNAVAILABLE',
      message:
        'Gemini AI service is temporarily busy. Please try again in a moment or continue in Demo Mode.',
    };
  }

  if (combinedLower.includes('invalid ai response') || combinedLower.includes('unexpected token')) {
    return {
      httpStatus: 502,
      code: 'INVALID_AI_RESPONSE',
      message:
        'The AI service returned an unreadable response. Please try again or continue in Demo Mode.',
    };
  }

  const cleanMessage =
    nestedMessage && !nestedMessage.trim().startsWith('{')
      ? nestedMessage
      : rawMessage && !rawMessage.trim().startsWith('{')
      ? rawMessage
      : 'Unable to process request with Gemini AI right now. Please try again or continue in Demo Mode.';

  return {
    httpStatus: 502,
    code: 'GEMINI_ERROR',
    message: cleanMessage,
  };
}
