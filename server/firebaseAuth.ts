import fs from 'fs';
import path from 'path';
import { createRemoteJWKSet, jwtVerify } from 'jose';

interface FirebaseClientConfigFile {
  projectId: string;
}

let cachedProjectId: string | null = null;

function getFirebaseProjectId(): string {
  if (cachedProjectId) return cachedProjectId;
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf8');
  const parsed = JSON.parse(raw) as FirebaseClientConfigFile;
  if (!parsed.projectId) {
    throw new Error('FIREBASE_PROJECT_ID_MISSING');
  }
  cachedProjectId = parsed.projectId;
  return cachedProjectId;
}

const JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string;
  picture: string | null;
  isAdmin: boolean;
}

function getAdminEmails(): string[] {
  const configured = process.env.ADMIN_EMAIL || 'jayshrimali448@gmail.com';
  return configured
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string, emailVerified: boolean): boolean {
  if (!emailVerified || !email) return false;
  return getAdminEmails().includes(email.trim().toLowerCase());
}

export async function verifyFirebaseIdToken(token: string): Promise<VerifiedFirebaseUser> {
  const projectId = getFirebaseProjectId();
  const issuer = `https://securetoken.google.com/${projectId}`;
  const { payload } = await jwtVerify(token, JWKS, {
    issuer,
    audience: projectId,
    algorithms: ['RS256'],
  });

  const uid = typeof payload.sub === 'string' && payload.sub.length > 0 ? payload.sub : '';
  if (!uid) {
    throw new Error('INVALID_TOKEN_SUBJECT');
  }

  const email = typeof payload.email === 'string' ? payload.email : '';
  const emailVerified = Boolean(payload.email_verified);
  const name =
    typeof payload.name === 'string' && payload.name.trim()
      ? payload.name.trim()
      : email.split('@')[0] || 'User';
  const picture = typeof payload.picture === 'string' ? payload.picture : null;

  return {
    uid,
    email,
    emailVerified,
    name,
    picture,
    isAdmin: isAdminEmail(email, emailVerified),
  };
}
