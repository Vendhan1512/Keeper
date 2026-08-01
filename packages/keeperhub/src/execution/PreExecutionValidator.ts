import { ExecutionRequest, ErrorCategory, SupportedAction, KeeperHubConfig } from "../types";
import { PolicyEngine } from "./PolicyEngine";

export class PreExecutionValidator {
  /**
   * Strictly validates an ExecutionRequest before it is submitted to the adapter.
   * Throws an error if validation fails.
   */
  static validate(request: ExecutionRequest, config?: Partial<KeeperHubConfig>): void {
    if (!request.wallet || !/^0x[a-fA-F0-9]{40}$/.test(request.wallet)) {
      throw {
        category: ErrorCategory.VALIDATION,
        message: `Invalid wallet address: ${request.wallet}`
      };
    }

    if (!request.chain || isNaN(Number(request.chain))) {
      throw {
        category: ErrorCategory.VALIDATION,
        message: `Unsupported or invalid chain ID: ${request.chain}`
      };
    }

    // Evaluate against Policy Engine rules
    PolicyEngine.evaluate(request);

    // Step 4.17 - Enforce Supported Actions
    const action = request.action.toUpperCase();
    if (!Object.values(SupportedAction).includes(action as SupportedAction) && 
        action !== 'TRANSFER' && action !== 'SWAP' && action !== 'APPROVE') { // Backwards compat
      throw {
        category: ErrorCategory.VALIDATION,
        message: `Unsupported action: ${request.action}`
      };
    }

    // Action-specific validation
    switch (action) {
      case SupportedAction.NATIVE_TRANSFER:
      case SupportedAction.ERC20_TRANSFER:
      case SupportedAction.TOKEN_SWAP:
      case 'TRANSFER':
      case 'SWAP':
        if (!request.parameters.amount || Number(request.parameters.amount) <= 0) {
          throw {
            category: ErrorCategory.VALIDATION,
            message: `Amount must be a positive number.`
          };
        }
        if ((action === SupportedAction.NATIVE_TRANSFER || action === SupportedAction.ERC20_TRANSFER || action === 'TRANSFER') && !request.parameters.to) {
          throw {
            category: ErrorCategory.VALIDATION,
            message: `Missing destination 'to' address for transfer.`
          };
        }
        break;
      case SupportedAction.ERC20_APPROVAL:
      case 'APPROVE':
        if (!request.parameters.tokenAddress || !request.parameters.spenderAddress) {
          throw {
            category: ErrorCategory.VALIDATION,
            message: `Approval requires tokenAddress and spenderAddress.`
          };
        }
        break;
      // Additional structural validations can be added here
    }

    // Step 4.19 - Demo Mode Verification
    if (config?.demoMode) {
      const maxValue = Number(config.demoMaxValueEth || '0.01');
      const reqAmount = Number(request.parameters.amount || 0);
      
      if (reqAmount > maxValue) {
        throw {
          category: ErrorCategory.VALIDATION,
          message: `Demo Mode Active: Transaction amount exceeds the safety threshold of ${maxValue}.`
        };
      }
      
      // Optionally enforce testnets only
      const testnets = ['11155111', '84532', '421614', '80001'];
      if (!testnets.includes(request.chain) && reqAmount > 0.001) {
         throw {
           category: ErrorCategory.VALIDATION,
           message: `Demo Mode Active: Mainnet transactions are capped at 0.001 ETH for safety.`
         };
      }
    }
  }
}
