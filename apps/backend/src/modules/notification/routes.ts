import { Router } from 'express';

export const notificationRoutes: import('express').Router = Router();

notificationRoutes.get('/', (req, res) => {
  res.json({ success: true, message: 'Notification Module Operational' });
});
