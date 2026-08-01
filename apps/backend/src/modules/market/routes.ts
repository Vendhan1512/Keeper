import { Router } from 'express';

export const marketRoutes: import('express').Router = Router();

marketRoutes.get('/', (req, res) => {
  res.json({ success: true, message: 'Market Data Module Operational' });
});
