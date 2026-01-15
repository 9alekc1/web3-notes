import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';
import path from 'path';
import { createHash, randomBytes, randomUUID } from 'crypto';

const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'data.json');
const adapter = new JSONFile(DB_PATH);
const defaultData = { users: {}, siwe_nonces: {}, sessions: {}, notes: {}, api_keys: {}, api_usage: {} } as any;
const db = new Low(adapter, defaultData);

async function ensure() {
  await db.read();
  db.data = db.data || defaultData;
  if (!(db.data as any).users) (db.data as any).users = {};
  if (!(db.data as any).siwe_nonces) (db.data as any).siwe_nonces = {};
  if (!(db.data as any).sessions) (db.data as any).sessions = {};
  if (!(db.data as any).notes) (db.data as any).notes = {};
  if (!(db.data as any).api_keys) (db.data as any).api_keys = {};
  if (!(db.data as any).api_usage) (db.data as any).api_usage = {};
  await db.write();
}

export async function initDb() {
  await ensure();
}

// Initialize DB at module load so other imports can safely use it
ensure().catch(err => {
  console.error('Failed to initialize DB', err);
});
export async function createNonce({ address, ttlSeconds = 600 }: { address?: string; ttlSeconds?: number }) {
  await ensure();
  const nonce = randomUUID().replace(/-/g, '').slice(0, 32);
  const expiresAt = Date.now() + ttlSeconds * 1000;
  (db.data as any).siwe_nonces[nonce] = { nonce, address: address || null, expiresAt, used: false };
  await db.write();
  return { nonce, expiresAt };
}

export async function getNonce(nonce: string) {
  await ensure();
  return (db.data as any).siwe_nonces[nonce];
}

export async function markNonceUsed(nonce: string) {
  await ensure();
  if ((db.data as any).siwe_nonces[nonce]) {
    (db.data as any).siwe_nonces[nonce].used = true;
    await db.write();
  }
}

export async function createSession(address: string, { ttlDays = 7 } = {}) {
  await ensure();
  const normalizedAddress = address.toLowerCase();
  if (!(db.data as any).users[normalizedAddress]) {
    (db.data as any).users[normalizedAddress] = { address: normalizedAddress, createdAt: Date.now() };
  }
  const id = randomUUID();
  const createdAt = Date.now();
  const expiresAt = Date.now() + ttlDays * 24 * 60 * 60 * 1000;
  (db.data as any).sessions[id] = { id, address: normalizedAddress, createdAt, expiresAt, revokedAt: null };
  await db.write();
  return { id, address: normalizedAddress, createdAt, expiresAt };
}

export async function getSession(id: string) {
  await ensure();
  return (db.data as any).sessions[id];
}

export async function revokeSession(id: string) {
  await ensure();
  if ((db.data as any).sessions[id]) {
    (db.data as any).sessions[id].revokedAt = Date.now();
    await db.write();
  }
}

export async function createNote({
  ownerAddress,
  title,
  body,
}: {
  ownerAddress: string;
  title?: string | null;
  body?: string | null;
}) {
  await ensure();
  const id = randomUUID();
  const now = Date.now();
  const note = {
    id,
    ownerAddress: ownerAddress.toLowerCase(),
    title: title ?? null,
    body: body ?? '',
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
  (db.data as any).notes[id] = note;
  await db.write();
  return note;
}

export async function listNotes(ownerAddress: string) {
  await ensure();
  const normalized = ownerAddress.toLowerCase();
  const notes = Object.values((db.data as any).notes || {}) as any[];
  return notes
    .filter(n => n.ownerAddress === normalized && !n.deletedAt)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getNote(id: string) {
  await ensure();
  const note = (db.data as any).notes[id];
  if (!note || note.deletedAt) return null;
  return note;
}

export async function updateNote(
  id: string,
  updates: { title?: string | null; body?: string | null }
) {
  await ensure();
  const note = (db.data as any).notes[id];
  if (!note || note.deletedAt) return null;
  if (updates.title !== undefined) note.title = updates.title;
  if (updates.body !== undefined) note.body = updates.body;
  note.updatedAt = Date.now();
  await db.write();
  return note;
}

export async function deleteNote(id: string) {
  await ensure();
  const note = (db.data as any).notes[id];
  if (!note || note.deletedAt) return null;
  note.deletedAt = Date.now();
  note.updatedAt = Date.now();
  await db.write();
  return note;
}

function hashApiKey(plaintext: string) {
  return createHash('sha256').update(plaintext).digest('hex');
}

export async function createApiKey(ownerAddress: string, name?: string | null) {
  await ensure();
  const normalized = ownerAddress.toLowerCase();

  const keys = Object.values((db.data as any).api_keys || {}) as any[];
  for (const key of keys) {
    if (key.ownerAddress === normalized && !key.revokedAt) {
      key.revokedAt = Date.now();
    }
  }

  const plaintext = randomBytes(32).toString('hex');
  const keyHash = hashApiKey(plaintext);
  const id = randomUUID();
  const now = Date.now();
  const keyLast4 = plaintext.slice(-4);
  const record = {
    id,
    ownerAddress: normalized,
    keyHash,
    keyLast4,
    name: name || null,
    createdAt: now,
    revokedAt: null,
    lastUsedAt: null,
  };
  (db.data as any).api_keys[id] = record;
  await db.write();
  return { plaintext, record };
}

export async function listApiKeys(ownerAddress: string) {
  await ensure();
  const normalized = ownerAddress.toLowerCase();
  const keys = Object.values((db.data as any).api_keys || {}) as any[];
  return keys.filter(k => k.ownerAddress === normalized).sort((a, b) => b.createdAt - a.createdAt);
}

export async function findActiveApiKeyByHash(keyHash: string) {
  await ensure();
  const keys = Object.values((db.data as any).api_keys || {}) as any[];
  return keys.find(k => k.keyHash === keyHash && !k.revokedAt) || null;
}

export async function touchApiKeyLastUsed(id: string) {
  await ensure();
  if ((db.data as any).api_keys[id]) {
    (db.data as any).api_keys[id].lastUsedAt = Date.now();
    await db.write();
  }
}

export async function revokeApiKey(id: string) {
  await ensure();
  if ((db.data as any).api_keys[id] && !(db.data as any).api_keys[id].revokedAt) {
    (db.data as any).api_keys[id].revokedAt = Date.now();
    await db.write();
  }
}

export async function revokeApiKeysForOwner(ownerAddress: string) {
  await ensure();
  const normalized = ownerAddress.toLowerCase();
  const keys = Object.values((db.data as any).api_keys || {}) as any[];
  for (const key of keys) {
    if (key.ownerAddress === normalized && !key.revokedAt) {
      key.revokedAt = Date.now();
    }
  }
  await db.write();
}

export async function logApiUsage(entry: {
  apiKeyId: string;
  ownerAddress: string;
  endpoint: string;
  method: string;
  statusCode: number;
}) {
  await ensure();
  const id = randomUUID();
  const now = Date.now();
  (db.data as any).api_usage[id] = { id, createdAt: now, ...entry };
  await db.write();
}

export function hashApiKeyForLookup(plaintext: string) {
  return hashApiKey(plaintext);
}

export default db;
