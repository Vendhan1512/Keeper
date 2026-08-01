import { Router } from 'express';

export const schedulerRoutes: import('express').Router = Router();

schedulerRoutes.get('/', (req, res) => {
  res.json({ success: true, message: 'Scheduler Module Operational' });
});
