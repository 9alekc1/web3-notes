import { RequestHandler } from 'express';
import { findActiveApiKeyByHash, hashApiKeyForLookup, touchApiKeyLastUsed } from '../db';

export const apiKeyGuard: RequestHandler = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) return res.status(401).json({ error: 'API key required' });

    const plaintext = match[1].trim();
    if (!plaintext) return res.status(401).json({ error: 'API key required' });

    const keyHash = hashApiKeyForLookup(plaintext);
    const key = await findActiveApiKeyByHash(keyHash);
    if (!key) return res.status(401).json({ error: 'Invalid API key' });

    await touchApiKeyLastUsed(key.id);
    (req as any).apiKey = { id: key.id, ownerAddress: key.ownerAddress, keyLast4: key.keyLast4 };
    (req as any).user = { address: key.ownerAddress };

    return next();
  } catch (err) {
    console.error('API key auth error', err);
    return res.status(500).json({ error: 'Internal error' });
  }
};
