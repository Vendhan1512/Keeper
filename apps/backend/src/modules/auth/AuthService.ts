import { Request, Response, NextFunction } from 'express';
import { SessionManager } from './SessionManager';
import { ApiKeyManager } from '../../../../packages/keeperhub/src/auth/ApiKeyManager';

export class AuthService {
  private static readonly COOKIE_NAME = 'keeperhub_session';

  /**
   * Upgrades a SIWE verification into a secure HTTP-Only session cookie
   */
  static async establishSession(res: Response, wallet: string): Promise<void> {
    const session = await SessionManager.createSession(wallet);
    
    // Bind session context to cookie (HTTP-only, Secure)
    res.cookie(this.COOKIE_NAME, session.jwt, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    });
  }

  /**
   * Destroys the current session cookie
   */
  static async destroySession(res: Response): Promise<void> {
    res.clearCookie(this.COOKIE_NAME);
  }

  /**
   * Express middleware to validate session cookies and block access
   */
  static async requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
    const token = req.cookies?.[AuthService.COOKIE_NAME] || req.headers.authorization?.split(' ')[1];

    if (!token) {
      res.status(401).json({ error: 'Unauthorized: Missing session cookie' });
      return;
    }

    try {
      const session = await SessionManager.getSession(token);
      if (!session) {
        res.status(401).json({ error: 'Unauthorized: Invalid or expired session' });
        return;
      }

      // Attach organization context securely to the request
      (req as any).user = {
        userId: session.userId,
        wallet: session.wallet,
        permissions: session.executionPermissions
      };
      
      next();
    } catch (err) {
      res.status(401).json({ error: 'Unauthorized: Session validation failed' });
    }
  }

  /**
   * Fetches the current organization context securely.
   * Strips out ANY server secrets or kh_ keys before returning.
   */
  static getOrganizationContext() {
    // Ensuring the `kh_` key NEVER reaches the frontend.
    // It exists entirely within the ApiKeyManager sandbox.
    ApiKeyManager.getInstance(); // Verifies the key exists locally
    return {
      status: 'active',
      environment: process.env.NODE_ENV || 'development'
    };
  }
}
