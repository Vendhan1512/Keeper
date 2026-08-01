export enum PermissionLevel {
  ALLOWED = 'ALLOWED',
  REQUIRES_CONFIRMATION = 'REQUIRES_CONFIRMATION',
  DENIED = 'DENIED'
}

export interface PermissionResult {
  level: PermissionLevel;
  reason?: string;
}

export class PermissionManager {
  static checkPermissions(action: string, parameters?: Record<string, any>): PermissionResult {
    const normalizedAction = action.toLowerCase();
    
    // Explicitly blocked malicious keywords
    if (normalizedAction.includes('exec') || normalizedAction.includes('eval') || normalizedAction.includes('admin')) {
      return { level: PermissionLevel.DENIED, reason: 'Action blocked by global security policy.' };
    }

    if (
      normalizedAction.includes('read') ||
      normalizedAction.includes('portfolio') ||
      normalizedAction.includes('balance') ||
      normalizedAction.includes('swap')
    ) {
      return { level: PermissionLevel.ALLOWED };
    }

    if (
      normalizedAction.includes('transfer entire') ||
      normalizedAction.includes('drain') ||
      normalizedAction.includes('withdraw all') ||
      (normalizedAction.includes('transfer') && parameters?.amount === 'ALL')
    ) {
      return { 
        level: PermissionLevel.REQUIRES_CONFIRMATION,
        reason: 'Action involves transferring all assets which requires manual confirmation.'
      };
    }

    return { 
      level: PermissionLevel.REQUIRES_CONFIRMATION, 
      reason: 'Unrecognized action requires manual confirmation.' 
    };
  }
}
