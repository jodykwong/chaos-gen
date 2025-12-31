// Error codes catalog
export const ERROR_CODES = {
  // Schema parsing errors (1000-1999)
  SCHEMA_PARSE_ERROR: 'schema-parse-error',
  SCHEMA_INVALID: 'schema-invalid',
  SCHEMA_EMPTY: 'schema-empty',

  // AI service errors (2000-2999)
  AI_SERVICE_UNAVAILABLE: 'ai-service-unavailable',
  AI_TIMEOUT: 'ai-timeout',
  AI_INVALID_RESPONSE: 'ai-invalid-response',

  // Quota errors (3000-3999)
  QUOTA_EXCEEDED: 'quota-exceeded',
  INVALID_API_KEY: 'invalid-api-key',

  // General errors (9000-9999)
  UNKNOWN_ERROR: 'unknown-error',
  NETWORK_ERROR: 'network-error'
} as const;

export type ErrorCode = typeof ERROR_CODES[keyof typeof ERROR_CODES];
