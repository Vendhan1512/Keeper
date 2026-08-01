export enum SigningScenario {
  READ_ONLY = 'READ_ONLY',
  USER_APPROVAL = 'USER_APPROVAL',
  KEEPERHUB_EXECUTION = 'KEEPERHUB_EXECUTION'
}

export class SigningPolicyManager {
  /**
   * Determines the required signing scenario based on the action intent.
   * 
   * Examples:
   * - Read-only (Portfolio Analysis) -> No Signature
   * - Transfer Funds -> User Approval (Wallet Signature)
   * - Supported native execution -> KeeperHub Execution
   * 
   * @param action The action type
   * @returns The corresponding SigningScenario
   */
  static getRequiredPolicy(action: string): SigningScenario {
    const normalizedAction = action.toLowerCase();

    // 1. Read-only actions
    if (
      normalizedAction.includes('read') ||
      normalizedAction.includes('portfolio') ||
      normalizedAction.includes('analyze') ||
      normalizedAction.includes('balance')
    ) {
      return SigningScenario.READ_ONLY;
    }

    if (
      normalizedAction.includes('transfer') ||
      normalizedAction.includes('send') ||
      normalizedAction.includes('withdraw')
    ) {
      return SigningScenario.USER_APPROVAL;
    }

    // 3. Automated actions handed off to KeeperHub
    // E.g. Swaps, routine rebalancing, staking via KeeperHub plugins
    return SigningScenario.KEEPERHUB_EXECUTION;
  }
}
