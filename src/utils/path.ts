const INVALID_SEGMENT_CHARS = /[/?#\\]/;

/**
 * Validate and encode a dynamic URL path segment.
 */
export function toPathSegment(value: string, fieldName: string): string {
  if (typeof value !== 'string') {
    throw new TypeError(`${fieldName} must be a string`);
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new TypeError(`${fieldName} cannot be empty`);
  }

  if (trimmed === '.' || trimmed === '..') {
    throw new TypeError(`${fieldName} cannot be '.' or '..'`);
  }

  if (INVALID_SEGMENT_CHARS.test(trimmed)) {
    throw new TypeError(
      `${fieldName} cannot include '/', '\\', '?', or '#' characters`,
    );
  }

  return encodeURIComponent(trimmed);
}
