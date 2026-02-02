import crypto from 'crypto';

export function generateState() {
  return crypto.randomBytes(32).toString('hex');
}

export function generateCodeVerifier() {
  return crypto.randomBytes(32).toString('base64url').replace(/=/g, '');
}

export function generateCodeChallenge(codeVerifier) {
  return crypto
    .createHash('sha256')
    .update(codeVerifier)
    .digest('base64url')
    .replace(/=/g, '');
}
