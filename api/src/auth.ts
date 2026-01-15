import express from 'express';
import { SiweMessage } from 'siwe';
import { createNonce, getNonce, markNonceUsed, createSession, getSession, revokeSession } from './db';

const router = express.Router();

const AUTH_DOMAIN = process.env.AUTH_DOMAIN || 'localhost:3000';
const AUTH_URI = process.env.AUTH_URI || 'http://localhost:3000';
const ALLOWED_CHAIN_IDS = process.env.ALLOWED_CHAIN_IDS ? process.env.ALLOWED_CHAIN_IDS.split(',').map(s => Number(s)) : [11155111]; // Sepolia default
const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME || 'session';

// GET /auth/nonce
router.get('/nonce', async (req, res) => {
  const { address } = req.query as any;
  const { nonce } = await createNonce({ address });
  res.json({ nonce });
});

// POST /auth/verify
// body: { message: string, signature: string }
router.post('/verify', async (req, res) => {
  const { message, signature } = req.body || {};
  if (!message || !signature) return res.status(400).json({ error: 'Missing message or signature' });

  let siweMsg: SiweMessage;
  try {
    siweMsg = new SiweMessage(message);
  } catch (err) {
    return res.status(400).json({ error: 'Invalid SIWE message format' });
  }

  // Basic checks
  if (siweMsg.domain !== AUTH_DOMAIN) return res.status(400).json({ error: 'Invalid domain in SIWE message' });
  if (!siweMsg.uri || !siweMsg.uri.startsWith(AUTH_URI)) return res.status(400).json({ error: 'Invalid URI in SIWE message' });
  if (siweMsg.nonce == null) return res.status(400).json({ error: 'Missing nonce in message' });

  // Validate nonce exists and not used and not expired
  const dbNonce = await getNonce(siweMsg.nonce);
  if (!dbNonce) return res.status(400).json({ error: 'Unknown nonce' });
  if (dbNonce.used) return res.status(400).json({ error: 'Nonce already used' });
  if (dbNonce.expiresAt < Date.now()) return res.status(400).json({ error: 'Nonce expired' });

  // Validate chainId if present
  if (siweMsg.chainId && !ALLOWED_CHAIN_IDS.includes(Number(siweMsg.chainId))) {
    return res.status(400).json({ error: 'Disallowed chainId' });
  }

  // Verify signature
  try {
    const fields = await siweMsg.validate(signature);
    // fields.address is the recovered address
  } catch (err: any) {
    console.error('SIWE validation failed', err);
    return res.status(400).json({ error: 'Invalid signature or message' });
  }

  // Mark nonce used
  await markNonceUsed(siweMsg.nonce);

  // Create session
  const session = await createSession(siweMsg.address);

  // Set cookie
  const secure = process.env.NODE_ENV === 'production';
  const maxAge = session.expiresAt - Date.now();
  res.cookie(SESSION_COOKIE_NAME, session.id, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    maxAge,
  });

  return res.json({ ok: true, address: siweMsg.address });
});

// POST /auth/logout
router.post('/logout', async (req, res) => {
  const sessionId = req.cookies?.[SESSION_COOKIE_NAME];
  if (sessionId) {
    await revokeSession(sessionId);
    res.clearCookie(SESSION_COOKIE_NAME);
  }
  res.json({ ok: true });
});

import { authGuard } from './middleware/auth';

// GET /auth/me (protected)
router.get('/me', authGuard, (req, res) => {
  return res.json({ address: (req as any).user.address });
});

// Example protected route
router.get('/protected', authGuard, (req, res) => {
  return res.json({ message: `You are authenticated as ${(req as any).user.address}` });
});

export default router;
