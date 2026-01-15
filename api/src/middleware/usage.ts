import { RequestHandler } from 'express';
import { logApiUsage } from '../db';

export const apiUsageLogger: RequestHandler = async (req, res, next) => {
  const apiKey = (req as any).apiKey;
  if (!apiKey) return next();

  res.on('finish', () => {
    logApiUsage({
      apiKeyId: apiKey.id,
      ownerAddress: apiKey.ownerAddress,
      endpoint: req.originalUrl,
      method: req.method,
      statusCode: res.statusCode,
    }).catch(err => {
      console.error('API usage log error', err);
    });
  });

  next();
};
