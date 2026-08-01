import { WalletRegistry } from "./WalletRegistry.js";
import jsonwebtoken from 'jsonwebtoken';
import { generateNonce, SiweMessage } from 'siwe';
import { redisClient } from '../../services/redis.js';

export interface SessionContext {
  userId: string;
  wallet: string;
  jwt: string;
  agentContext: string;
  executionPermissions: string[];
  sessionExpiry: string;
}

export class SessionManager {
  private static readonly NONCE_PREFIX = 'siwe:nonce:';
  private static readonly SESSION_PREFIX = 'auth:session:';

  static async generateNonce(wallet: string): Promise<string> {
    const nonce = generateNonce();
    await redisClient.set(`${this.NONCE_PREFIX}${wallet}`, nonce, 'EX', 300); // 5 minute TTL for nonce
    return nonce;
  }

  static async verifySignature(message: string, signature: string): Promise<string | null> {
    try {
      const siweMessage = new SiweMessage(message);
      const expectedNonce = await redisClient.get(`${this.NONCE_PREFIX}${siweMessage.address}`);
      
      if (!expectedNonce || expectedNonce !== siweMessage.nonce) {
        return null;
      }
      
      const verified = await siweMessage.verify({ signature, nonce: expectedNonce });
      if (verified.success) {
        return verified.data.address;
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  static async createSession(wallet: string): Promise<SessionContext> {
    const walletRecord = await WalletRegistry.registerOrUpdate(wallet);
    
    // Issue real JWT
    const payload = { id: `usr_${wallet.substring(2, 8)}`, wallet, role: 'user' };
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw new Error('FATAL: JWT_SECRET environment variable is not set. Cannot issue session tokens.');
    }
    const jwt = jsonwebtoken.sign(payload, jwtSecret, { expiresIn: '24h' });
    
    const expiryDate = new Date();
    expiryDate.setHours(expiryDate.getHours() + 24);

    const session: SessionContext = {
      userId: payload.id,
      wallet,
      jwt,
      agentContext: "default",
      executionPermissions: walletRecord.permissions,
      sessionExpiry: expiryDate.toISOString()
    };

    // Store session with 24 hour TTL (86400 seconds)
    await redisClient.set(`${this.SESSION_PREFIX}${jwt}`, JSON.stringify(session), 'EX', 86400);
    await redisClient.del(`${this.NONCE_PREFIX}${wallet}`); // consume nonce to prevent replay attacks
    return session;
  }

  static async getSession(jwt: string): Promise<SessionContext | undefined> {
    const sessionStr = await redisClient.get(`${this.SESSION_PREFIX}${jwt}`);
    if (sessionStr) {
      const session: SessionContext = JSON.parse(sessionStr);
      if (new Date(session.sessionExpiry) > new Date()) {
        return session;
      }
    }
    return undefined;
  }
}
