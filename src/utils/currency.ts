function assertFiniteNumber(value: number, name: string): void {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${name} amount must be a finite number`);
  }
}

/**
 * Converts a Naira amount (major currency unit) to Kobo (minor currency unit).
 * Values are rounded to the nearest Kobo using JavaScript's Math.round policy.
 */
export function nairaToKobo(naira: number): number {
  assertFiniteNumber(naira, 'Naira');
  const kobo = Math.round(naira * 100);
  if (!Number.isSafeInteger(kobo)) {
    throw new RangeError('Naira amount is outside the safe Kobo range');
  }
  return kobo;
}

/**
 * Converts a Kobo amount (minor currency unit) to Naira (major currency unit).
 */
export function koboToNaira(kobo: number): number {
  assertFiniteNumber(kobo, 'Kobo');
  if (!Number.isSafeInteger(kobo)) {
    throw new RangeError('Kobo amount must be a safe integer');
  }
  return kobo / 100;
}
