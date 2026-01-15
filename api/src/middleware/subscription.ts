import { RequestHandler } from 'express';
import { getSubscriptionStatus } from '../subscription';

export const subscriptionGuard: RequestHandler = async (req, res, next) => {
  try {
    const address = (req as any).user?.address;
    if (!address) return res.status(401).json({ error: 'Not authenticated' });

    const status = await getSubscriptionStatus(address);
    if (!status.isActive) return res.status(403).json({ error: 'Subscription required' });
    return next();
  } catch (err) {
    console.error('Subscription guard error', err);
    return res.status(503).json({ error: 'Subscription unavailable' });
  }
};
