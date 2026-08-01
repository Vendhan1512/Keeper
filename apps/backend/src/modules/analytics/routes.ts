import { Router } from 'express';

export const analyticsRoutes: import('express').Router = Router();

analyticsRoutes.get('/', (req, res) => {
  res.json({ success: true, message: 'Analytics Module Operational' });
});
