export interface SmartContractMetadata {
  protocol: string;
  contractAddress: string;
  abi: any[];
  supportedActions: string[];
  supportedChains: string[];
}

export class SmartContractRegistry {
  private static contracts: Map<string, SmartContractMetadata> = new Map();

  /**
   * Registers a new smart contract in the registry.
   */
  static registerContract(metadata: SmartContractMetadata): void {
    const key = this.getRegistryKey(metadata.contractAddress, metadata.supportedChains);
    this.contracts.set(key, metadata);
  }

  /**
   * Retrieves smart contract metadata by address and chain.
   */
  static getContract(address: string, chainId: string): SmartContractMetadata | undefined {
    // Find the contract that matches the address and supports the given chain
    for (const [_, metadata] of this.contracts.entries()) {
      if (
        metadata.contractAddress.toLowerCase() === address.toLowerCase() &&
        metadata.supportedChains.includes(chainId)
      ) {
        return metadata;
      }
    }
    return undefined;
  }

  /**
   * Checks if an action is supported by a specific contract on a specific chain.
   */
  static isActionSupported(address: string, chainId: string, action: string): boolean {
    const contract = this.getContract(address, chainId);
    if (!contract) return false;
    return contract.supportedActions.includes(action);
  }

  /**
   * Returns all registered contracts.
   */
  static getAllContracts(): SmartContractMetadata[] {
    return Array.from(this.contracts.values());
  }
  
  private static getRegistryKey(address: string, chains: string[]): string {
    return `${address.toLowerCase()}-${chains.sort().join(',')}`;
  }
}
