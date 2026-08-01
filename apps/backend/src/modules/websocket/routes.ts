import { Router } from 'express';

export const websocketRoutes: import('express').Router = Router();

websocketRoutes.get('/', (req, res) => {
  res.json({ success: true, message: 'WebSocket Module Operational' });
});

// Note: Actual WebSocket attachment happens at the server level,
// this just acts as an HTTP health check for the module.
