import express from 'express';
import { authGuard } from './middleware/auth';
import { subscriptionGuard } from './middleware/subscription';
import { listNotes } from './db';

const router = express.Router();

router.use(authGuard, subscriptionGuard);

// GET /premium/notes-export
router.get('/notes-export', async (req, res) => {
  const ownerAddress = ((req as any).user.address as string).toLowerCase();
  const notes = await listNotes(ownerAddress);
  return res.json({ notes });
});

export default router;
