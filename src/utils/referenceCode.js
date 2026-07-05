import crypto from 'crypto';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const REFERENCE_CODE_PATTERN = /^[A-Z0-9]{8,10}$/;

export function generateReferenceCode(length = 10) {
  const bytes = crypto.randomBytes(length);
  let code = '';

  for (const byte of bytes) {
    code += ALPHABET[byte % ALPHABET.length];
  }

  return code;
}

export function normalizeReferenceCode(referenceCode) {
  if (!referenceCode) {
    return null;
  }

  return String(referenceCode).trim().toUpperCase();
}

export function isValidReferenceCode(referenceCode) {
  return REFERENCE_CODE_PATTERN.test(referenceCode);
}
