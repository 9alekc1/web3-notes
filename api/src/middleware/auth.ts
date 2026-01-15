import { RequestHandler } from 'express';
import { getSession } from '../db';

export const authGuard: RequestHandler = async (req, res, next) => {
  try {
    const sessionCookieName = process.env.SESSION_COOKIE_NAME || 'session';
    const sessionId = req.cookies?.[sessionCookieName];
    if (!sessionId) return res.status(401).json({ error: 'Not authenticated' });

    const session = await getSession(sessionId);
    if (!session) return res.status(401).json({ error: 'Invalid session' });
    if (session.revokedAt) return res.status(401).json({ error: 'Session revoked' });
    if (session.expiresAt < Date.now()) return res.status(401).json({ error: 'Session expired' });

    (req as any).user = { address: session.address };
    next();
  } catch (err) {
    console.error('Auth guard error', err);
    return res.status(500).json({ error: 'Internal error' });
  }
};
