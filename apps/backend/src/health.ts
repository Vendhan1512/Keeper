import { Router } from 'express';
import { redisClient } from './services/redis.js';
import client from 'prom-client';
import { AuthHealthService } from './modules/health/AuthHealthService.js';

export const healthRoutes: import('express').Router = Router();

// Enable standard Prometheus default metrics
client.collectDefaultMetrics({ prefix: 'keeperhub_' });

healthRoutes.get('/', async (req, res) => {
  try {
    const start = Date.now();
    await redisClient.ping();
    const latency = Date.now() - start;

    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      redis: { status: 'connected', latencyMs: latency }
    });
  } catch (error: any) {
    res.status(503).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      redis: { status: 'disconnected', error: error.message }
    });
  }
});

healthRoutes.get('/metrics', async (req, res) => {
  res.set('Content-Type', client.register.contentType);
  res.send(await client.register.metrics());
});

healthRoutes.get('/auth', async (req, res) => {
  const summary = await AuthHealthService.verifyHealth();
  const statusCode = summary.status === 'ok' ? 200 : summary.status === 'degraded' ? 200 : 503;
  res.status(statusCode).json(summary);
});
