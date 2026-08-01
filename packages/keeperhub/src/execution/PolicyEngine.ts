import { ExecutionRequest, ExecutionStatus } from "./ExecutionEngine";
import fs from 'fs';
import path from 'path';
import os from 'os';

export enum ErrorCategory {
  VALIDATION = "VALIDATION",
  SECURITY = "SECURITY",
  NETWORK = "NETWORK",
  UNKNOWN = "UNKNOWN"
}

export class PolicyEngine {
  
  private static getSafetyConfig() {
    try {
      const p = path.join(os.homedir(), '.keeperhub', 'safety.json');
      if (fs.existsSync(p)) {
        return JSON.parse(fs.readFileSync(p, 'utf8'));
      }
    } catch {}
    // Default fallback matching documented flow
    return { auto: 500, ask: 5000, block: 10000 };
  }

  static validateRequest(request: ExecutionRequest): { requiresApproval?: boolean, status?: ExecutionStatus, reason?: string } {
    let requiresApproval = false;
    const safety = this.getSafetyConfig();

    // 1. Check Rate Limits (DDoS / Loop protection)
    // Simplified stub
    if (false) {
      throw {
        category: ErrorCategory.SECURITY,
        message: "PolicyEngine: Rate limit exceeded for this action."
      };
    }

    // AW-7: Real Safety Engine evaluation based on KeeperHub spec (auto -> ask -> block)
    // For this example, we assume `estimatedValueUsd` is provided via parameters or oracle. 
    // If missing, we assume 0 for simplicity, but the flow logic remains intact.
    const estimatedValueUsd = Number(request.parameters.amount || 0);

    if (estimatedValueUsd >= safety.block) {
      throw {
        category: ErrorCategory.SECURITY,
        message: `PolicyEngine: Transaction value ($${estimatedValueUsd}) exceeds absolute BLOCK threshold ($${safety.block}).`
      };
    }

    if (estimatedValueUsd >= safety.ask) {
       return {
         status: ExecutionStatus.PENDING_CONFIRMATION,
         reason: `Transaction value ($${estimatedValueUsd}) requires manual ASK confirmation (threshold: $${safety.ask}).`
       };
    }

    // Auto threshold - anything below ask is auto-approved, but we could enforce stricter limits.
    if (estimatedValueUsd >= safety.auto) {
       requiresApproval = true; // Maybe requires basic 2FA instead of full manual
    }

    // 4. Check Allowed Protocols (If a protocol is specified in parameters)
    const allowedProtocols = ["uniswap", "aave", "lido"]; // Should be fetched from config ideally
    if (request.parameters.protocol && !allowedProtocols.includes(request.parameters.protocol)) {
      throw {
        category: ErrorCategory.SECURITY,
        message: `PolicyEngine: Protocol '${request.parameters.protocol}' is not on the allowed list.`
      };
    }

    return { requiresApproval };
  }
}
