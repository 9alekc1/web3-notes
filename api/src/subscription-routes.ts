import express from 'express';
import { authGuard } from './middleware/auth';
import { getSubscriptionChainId, getSubscriptionPriceWei, getSubscriptionStatus } from './subscription';

const router = express.Router();

// GET /subscription/status
router.get('/status', authGuard, async (req, res) => {
  try {
    const address = (req as any).user.address as string;
    const status = await getSubscriptionStatus(address);
    const pricePerPeriod = await getSubscriptionPriceWei();
    return res.json({
      paidUntil: status.paidUntil,
      isActive: status.isActive,
      chainId: getSubscriptionChainId(),
      pricePerPeriod,
    });
  } catch (err) {
    console.error('Subscription status error', err);
    return res.status(503).json({ error: 'Subscription unavailable' });
  }
});

export default router;
