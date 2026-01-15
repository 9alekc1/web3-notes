import express from 'express';
import { apiKeyGuard } from './middleware/api-key';
import { subscriptionGuard } from './middleware/subscription';
import { apiUsageLogger } from './middleware/usage';
import { listNotes } from './db';

const router = express.Router();

router.use(apiKeyGuard, subscriptionGuard, apiUsageLogger);

// GET /api/v1/premium/notes
router.get('/notes', async (req, res) => {
  const ownerAddress = ((req as any).user.address as string).toLowerCase();
  const notes = await listNotes(ownerAddress);
  return res.json({ notes });
});

export default router;
