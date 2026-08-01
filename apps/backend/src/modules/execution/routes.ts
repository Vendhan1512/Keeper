import { Router } from 'express';
import { planExecution, runExecution, getExecution, getExecutionHistory, getExecutionMetrics, streamExecution, cancelExecution } from './controller.js';
import { validateSchema, executionRequestSchema } from '../../middleware/validation.js';

export const executionRoutes = Router();

executionRoutes.post('/', validateSchema(executionRequestSchema), runExecution);
executionRoutes.post('/plan', planExecution);
executionRoutes.get('/history', getExecutionHistory);
executionRoutes.get('/metrics', getExecutionMetrics);
executionRoutes.post('/:id/cancel', cancelExecution);
executionRoutes.get('/:id/stream', streamExecution);
executionRoutes.get('/:id', getExecution);

export default executionRoutes;
