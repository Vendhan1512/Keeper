import { Router } from 'express';

export const strategyRoutes: import('express').Router = Router();

strategyRoutes.get('/', (req, res) => {
  res.json({ success: true, message: 'Strategy Module Operational' });
});
