import { Request, Response } from 'express';
import { SessionManager } from './SessionManager';
import { AuthService } from './AuthService';

export const getNonce = async (req: Request, res: Response) => {
  const { wallet } = req.query;
  if (!wallet || typeof wallet !== 'string') return res.status(400).json({ error: "Wallet required" });
  
  const nonce = await SessionManager.generateNonce(wallet);
  res.json({ nonce });
};

export const verifySignature = async (req: Request, res: Response) => {
  const { message, signature } = req.body;
  if (!message || !signature) return res.status(400).json({ error: "Message and signature required" });

  const wallet = await SessionManager.verifySignature(message, signature);
  if (!wallet) return res.status(401).json({ error: "Invalid signature or nonce expired" });

  await AuthService.establishSession(res, wallet);
  res.json({ success: true, message: 'Session established securely via cookie' });
};
