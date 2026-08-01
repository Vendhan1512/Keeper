import { Request, Response, NextFunction } from 'express';
import { AuthScope } from '@keeperhub/core/http/KeeperHubRequestWrapper';

export interface ClassifiedRequest extends Request {
  targetAuthScope?: AuthScope;
}

/**
 * Authorization Middleware (Module 4)
 * Classifies outgoing/proxied requests based on official KeeperHub documentation scope rules:
 * - kh_ API key: Workflow CRUD, Workflow execution, Integrations, Billing
 * - Session Cookie: Wallet provisioning/deletion, Profile, Password change, Wallet export
 * - wfb_ key: Webhook triggers
 */
export function classifyAuthScope(req: ClassifiedRequest, res: Response, next: NextFunction): void {
  const path = req.path.toLowerCase();

  if (
    path.startsWith('/workflows') ||
    path.startsWith('/executions') ||
    path.startsWith('/integrations') ||
    path.startsWith('/billing')
  ) {
    req.targetAuthScope = AuthScope.ORG_SCOPED;
  } else if (
    path.startsWith('/wallet/provision') ||
    path.startsWith('/wallet/delete') ||
    path.startsWith('/wallet/export') ||
    path.startsWith('/user/profile') ||
    path.startsWith('/user/password')
  ) {
    req.targetAuthScope = AuthScope.USER_SCOPED;
  } else if (path.startsWith('/webhooks')) {
    req.targetAuthScope = AuthScope.WEBHOOK_SCOPED;
  } else {
    // Default fallback to Organization scope for general APIs
    req.targetAuthScope = AuthScope.ORG_SCOPED;
  }

  next();
}
