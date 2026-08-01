export class ExplorerService {
  /**
   * Generates a block explorer URL for a given transaction hash based on chain ID.
   */
  static getTransactionUrl(chainId: string, txHash: string): string {
    switch (chainId) {
      case '1':
        return `https://etherscan.io/tx/${txHash}`;
      case '137':
        return `https://polygonscan.com/tx/${txHash}`;
      case '42161':
        return `https://arbiscan.io/tx/${txHash}`;
      case '10':
        return `https://optimistic.etherscan.io/tx/${txHash}`;
      case '8453':
        return `https://basescan.org/tx/${txHash}`;
      case '11155111': // Sepolia
        return `https://sepolia.etherscan.io/tx/${txHash}`;
      default:
        // Fallback to Etherscan for unknown chains
        return `https://etherscan.io/tx/${txHash}`;
    }
  }
}
