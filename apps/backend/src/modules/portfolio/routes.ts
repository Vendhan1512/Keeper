import { Router } from 'express';

export const portfolioRoutes: import('express').Router = Router();

portfolioRoutes.get('/', (req, res) => {
  res.json({ success: true, message: 'Portfolio Module Operational' });
});
