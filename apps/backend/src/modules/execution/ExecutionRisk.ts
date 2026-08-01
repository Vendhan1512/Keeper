import { ExecutionRequest } from "@keeperhub/sdk";

export class ExecutionRisk {
  static evaluate(req: ExecutionRequest): void {
    // Throws an error (which fails the pipeline) if risk tolerances are breached
    const action = req.action.toLowerCase();
    
    // Slippage bounds check
    if (action === "swap" && req.parameters?.slippageTolerance > 5.0) {
      throw new Error("Risk Failed: Slippage tolerance exceeds maximum allowed (5%).");
    }

    // Protocol Whitelist (Unsupported protocol check)
    if (action === "stake" || action === "deposit") {
      const allowedProtocols = ["aave", "lido", "compound", "maker"];
      if (!allowedProtocols.includes(req.parameters?.protocol?.toLowerCase())) {
        throw new Error("Risk Failed: Protocol not supported or recognized.");
      }
    }
    
    // Additional generic mock heuristics
    if (req.parameters?.expiredQuote === true) {
       throw new Error("Risk Failed: Execution quote has expired. Must requote.");
    }
    
    console.log(`[Risk Engine] Pre-flight execution risk approved for ${req.executionId}`);
  }
}
