import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { AdminRole } from '../types/auth.js';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  roles: AdminRole[];
  permissions: string[];
  iat: number;
  exp: number;
}

export function generateOpaqueToken(byteLength = 48): string {
  return randomBytes(byteLength).toString('base64url');
}

export function hashOpaqueToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

function toBase64Url(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}

export function signAccessToken(
  claims: Omit<AccessTokenPayload, 'iat' | 'exp'>,
  secret: string,
  ttlSeconds: number,
): { token: string; expiresAt: string } {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload: AccessTokenPayload = {
    ...claims,
    iat: nowSec,
    exp: nowSec + ttlSeconds,
  };

  const headerSegment = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadSegment = toBase64Url(JSON.stringify(payload));
  const signingInput = `${headerSegment}.${payloadSegment}`;
  const signature = createHmac('sha256', secret).update(signingInput).digest('base64url');

  return {
    token: `${signingInput}.${signature}`,
    expiresAt: new Date(payload.exp * 1000).toISOString(),
  };
}

export function verifyAccessToken(token: string, secret: string): AccessTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  const [headerSegment, payloadSegment, signatureSegment] = parts;
  if (!headerSegment || !payloadSegment || !signatureSegment) {
    return null;
  }

  const signingInput = `${headerSegment}.${payloadSegment}`;
  const expectedSig = createHmac('sha256', secret).update(signingInput).digest();

  let actualSig: Buffer;
  try {
    actualSig = Buffer.from(signatureSegment, 'base64url');
  } catch {
    return null;
  }

  if (actualSig.length !== expectedSig.length || !timingSafeEqual(actualSig, expectedSig)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(payloadSegment, 'base64url').toString('utf8'),
    ) as AccessTokenPayload;

    const nowSec = Math.floor(Date.now() / 1000);
    if (
      typeof decoded.sub !== 'string' ||
      typeof decoded.exp !== 'number' ||
      decoded.exp <= nowSec
    ) {
      return null;
    }

    return decoded;
  } catch {
    return null;
  }
}
