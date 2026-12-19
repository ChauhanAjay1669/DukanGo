import { Router } from 'express';
import { getDatabaseStatus } from '../database/connection.js';
import { env } from '../config/env.js';

const router = Router();

router.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      service: 'dukaango-api',
      tagline: 'Har Dukaan, Ab Online!',
      status: 'ok',
      environment: env.NODE_ENV,
      database: getDatabaseStatus(),
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
