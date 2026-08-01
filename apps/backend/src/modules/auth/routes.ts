import { Router } from 'express';
import { getNonce, verifySignature } from './controller';

export const authRoutes = Router();

authRoutes.get('/nonce', getNonce);
authRoutes.post('/verify', verifySignature);

export default authRoutes;
