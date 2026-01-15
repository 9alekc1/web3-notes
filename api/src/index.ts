import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRouter from './auth';
import notesRouter from './notes';
import subscriptionRouter from './subscription-routes';
import premiumRouter from './premium';
import apiKeysRouter from './apikeys';
import apiKeyPremiumRouter from './api-key-premium';
import { initDb } from './db';

const app = express();
const PORT = process.env.PORT || 3001;
const WEB_ORIGIN = process.env.WEB_ORIGIN || 'http://localhost:3000';

app.use(cors({ origin: WEB_ORIGIN, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.use('/auth', authRouter);
app.use('/notes', notesRouter);
app.use('/subscription', subscriptionRouter);
app.use('/premium', premiumRouter);
app.use('/apikeys', apiKeysRouter);
app.use('/api/v1/premium', apiKeyPremiumRouter);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

(async () => {
  try {
    await initDb();
    app.listen(PORT, () => {
      console.log(`API server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server', err);
    process.exit(1);
  }
})();


