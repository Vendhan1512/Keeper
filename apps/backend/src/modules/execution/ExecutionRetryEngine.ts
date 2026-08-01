import { ExecutionRequest } from "@keeperhub/sdk";

export interface RetryVerdict {
  shouldRetry: boolean;
  reason?: string;
}

export class ExecutionRetryEngine {
  /**
   * Evaluates errors granularly instead of a blanket retry (Step 2.11)
   */
  static evaluate(error: any, request: ExecutionRequest, currentRetryCount: number): RetryVerdict {
    const MAX_RETRIES = 3;

    if (currentRetryCount >= MAX_RETRIES) {
      return { shouldRetry: false, reason: "Max retry limit reached." };
    }

    const errMsg = (error.message || "").toLowerCase();

    // 1. User Rejected Signature -> Stop immediately
    if (errMsg.includes("rejected") || errMsg.includes("denied")) {
      return { shouldRetry: false, reason: "User rejected transaction signature." };
    }

    // 2. Invalid Parameters -> Stop immediately
    if (errMsg.includes("validation") || errMsg.includes("invalid") || errMsg.includes("policy")) {
      return { shouldRetry: false, reason: "Invalid parameters or policy failure." };
    }

    // 3. RPC Timeout / Network -> Retry
    if (errMsg.includes("timeout") || errMsg.includes("network") || errMsg.includes("fetch")) {
      return { shouldRetry: true, reason: "Network or RPC instability detected." };
    }

    // 4. Gas Too Low -> Retry (Triggers simulated gas bump via backend)
    if (errMsg.includes("gas") || errMsg.includes("underpriced")) {
      return { shouldRetry: true, reason: "Gas too low. Simulating gas limit bump and retrying." };
    }

    // Default to false for unknown errors to prevent dangerous infinite execution loops
    return { shouldRetry: false, reason: "Unknown error category. Safely aborting." };
  }
}
