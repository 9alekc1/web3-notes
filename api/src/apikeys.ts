import express from 'express';
import { authGuard } from './middleware/auth';
import { subscriptionGuard } from './middleware/subscription';
import { createApiKey, listApiKeys, revokeApiKey, revokeApiKeysForOwner } from './db';

const router = express.Router();

router.use(authGuard, subscriptionGuard);

// POST /apikeys
router.post('/', async (req, res) => {
  const ownerAddress = ((req as any).user.address as string).toLowerCase();
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : null;
  const { plaintext, record } = await createApiKey(ownerAddress, name);
  return res.status(201).json({
    apiKey: plaintext,
    key: {
      id: record.id,
      name: record.name,
      keyLast4: record.keyLast4,
      createdAt: record.createdAt,
      lastUsedAt: record.lastUsedAt,
      revokedAt: record.revokedAt,
    },
  });
});

// GET /apikeys
router.get('/', async (req, res) => {
  const ownerAddress = ((req as any).user.address as string).toLowerCase();
  const keys = await listApiKeys(ownerAddress);
  return res.json({
    keys: keys.map(k => ({
      id: k.id,
      name: k.name,
      keyLast4: k.keyLast4,
      createdAt: k.createdAt,
      lastUsedAt: k.lastUsedAt,
      revokedAt: k.revokedAt,
    })),
  });
});

// POST /apikeys/revoke
router.post('/revoke', async (req, res) => {
  const ownerAddress = ((req as any).user.address as string).toLowerCase();
  const id = typeof req.body?.id === 'string' ? req.body.id.trim() : null;
  if (id) {
    await revokeApiKey(id);
  } else {
    await revokeApiKeysForOwner(ownerAddress);
  }
  return res.json({ ok: true });
});

export default router;
