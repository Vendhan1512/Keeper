import { ExecutionRequest } from "@keeperhub/sdk";

export class ExecutionValidator {
  static validate(req: ExecutionRequest): boolean {
    if (!req.executionId || !req.wallet || !req.chain || !req.action) {
      throw new Error("Validation Failed: Missing core execution fields.");
    }

    if (!/^0x[a-fA-F0-9]{40}$/.test(req.wallet)) {
      throw new Error(`Validation Failed: Invalid wallet address format: ${req.wallet}`);
    }

    // Action Specific Validation (Step 2.4)
    const action = req.action.toLowerCase();
    
    if (action === "transfer") {
      const amount = Number(req.parameters?.amount);
      if (isNaN(amount) || amount <= 0) {
        throw new Error("Validation Failed: Transfer amount must be positive.");
      }
    }
    
    if (action === "swap") {
      if (req.parameters?.from === req.parameters?.to) {
        throw new Error("Validation Failed: Cannot swap identical assets.");
      }
    }

    if (action === "approve") {
      if (!/^0x[a-fA-F0-9]{40}$/.test(req.parameters?.spender || "")) {
        throw new Error("Validation Failed: Invalid spender address for approval.");
      }
    }

    if (action === "bridge") {
      const supportedChains = ["ethereum", "arbitrum", "optimism", "polygon", "base"];
      if (!supportedChains.includes(req.parameters?.targetChain?.toLowerCase())) {
        throw new Error("Validation Failed: Unsupported bridge target chain.");
      }
    }

    console.log(`[Validator] Validated execution request payload for ${req.executionId}`);
    return true;
  }
}
