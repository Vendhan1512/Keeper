import { Router } from 'express';
import { analyzeWallet, getDecision, getPlan } from './controller';

export const agentRoutes: import('express').Router = Router();

agentRoutes.post('/analyze', analyzeWallet);
agentRoutes.post('/decision', getDecision);
agentRoutes.post('/plan', getPlan);
