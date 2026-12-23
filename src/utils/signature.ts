import crypto from 'node:crypto';

/**
 * Verifies the HMAC SHA-256 signature of a Chowdeck webhook payload.
 *
 * The payload must be the exact raw request bytes received by the server.
 */
export function verifySignature(
  rawBody: string | Buffer,
  signature: string,
  secret: string,
): boolean {
  if (
    (typeof rawBody !== 'string' && !Buffer.isBuffer(rawBody)) ||
    typeof signature !== 'string' ||
    typeof secret !== 'string' ||
    rawBody.length === 0 ||
    signature.length === 0 ||
    secret.length === 0
  ) {
    return false;
  }

  const cleanSignature = signature.startsWith('sha256=')
    ? signature.slice('sha256='.length)
    : signature;

  if (!/^[0-9a-fA-F]{64}$/.test(cleanSignature)) {
    return false;
  }

  const computedBuffer = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest();
  const signatureBuffer = Buffer.from(cleanSignature, 'hex');

  return crypto.timingSafeEqual(signatureBuffer, computedBuffer);
}
