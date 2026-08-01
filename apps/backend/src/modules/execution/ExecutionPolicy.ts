import { ExecutionRequest, ExecutionStatus } from "@keeperhub/sdk";

export interface PolicyResolution {
  status: ExecutionStatus | "PASS";
  reason?: string;
}

export class ExecutionPolicy {
  static enforce(req: ExecutionRequest): PolicyResolution {
    const action = req.action.toLowerCase();
    
    // MOCK: In a real system, the JWT is passed in the request header, verified by middleware,
    // and the SessionManager provides the true activePermissions. 
    // For this demonstration, we assume standard permissions.
    const activePermissions = ["READ_PORTFOLIO", "SWAP_ASSETS", "BRIDGE_FUNDS"]; 

    // Step 3.5 - Execution Permissions Check
    if (action === "transfer_entire_wallet" || req.parameters?.drain === true) {
       return {
         status: ExecutionStatus.PENDING_CONFIRMATION,
         reason: "Action 'Transfer Entire Wallet' requires explicit user confirmation."
       };
    }

    if (action === "transfer" && !activePermissions.includes("TRANSFER_FUNDS")) {
       return {
         status: ExecutionStatus.PENDING_CONFIRMATION,
         reason: "Action requires elevated TRANSFER_FUNDS permission."
       };
    }

    // 1. Swap > 80% portfolio -> REQUIRE_CONFIRMATION
    if (action === "swap" && req.parameters?.percentage > 80) {
      return { 
        status: ExecutionStatus.PENDING_CONFIRMATION, 
        reason: "Swap exceeds 80% of portfolio. User confirmation required." 
      };
    }

    // 2. Transfer to unknown address -> BLOCK
    // For demo purposes, we consider any address ending in '0000' as a mock unknown/blacklisted address
    if (action === "transfer" && req.parameters?.to?.endsWith("0000")) {
      return {
        status: ExecutionStatus.BLOCKED,
        reason: "Transfer destination is untrusted/blacklisted."
      };
    }

    // 3. Large approval -> REQUIRE_CONFIRMATION
    if (action === "approve" && req.parameters?.amount === "infinite") {
      return {
        status: ExecutionStatus.PENDING_CONFIRMATION,
        reason: "Infinite approval requested. User confirmation required."
      };
    }

    console.log(`[Policy] Global security policies passed for ${req.executionId}`);
    return { status: "PASS" };
  }
}
