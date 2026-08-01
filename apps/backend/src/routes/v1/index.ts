import { Router } from 'express';
import { agentRoutes } from '../../modules/agent/routes';
import { executionRoutes } from '../../modules/execution/routes';

export const v1Routes = Router();
v1Routes.get('/health', (req, res) => res.json({ status: 'ok', version: 'v1' }));
v1Routes.use('/agent', agentRoutes);
v1Routes.use('/execution', executionRoutes);
