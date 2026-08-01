export interface WalletRecord {
  address: string;
  primaryChain: string;
  supportedChains: string[];
  connectedAt: string;
  permissions: string[];
  lastActivity: string;
}

export class WalletRegistry {

  private static store: Map<string, WalletRecord> = new Map();

  static async registerOrUpdate(address: string): Promise<WalletRecord> {
    const existing = this.store.get(address);
    const now = new Date().toISOString();
    
    if (existing) {
      existing.lastActivity = now;
      this.store.set(address, existing);
      console.log(`[WalletRegistry] Updated activity for wallet ${address}`);
      return existing;
    }

    const newRecord: WalletRecord = {
      address,
      primaryChain: "ethereum",
      supportedChains: ["ethereum", "arbitrum", "optimism", "base"],
      connectedAt: now,

      permissions: ["READ_PORTFOLIO", "SWAP_ASSETS", "BRIDGE_FUNDS"], 
      lastActivity: now
    };

    this.store.set(address, newRecord);
    console.log(`[WalletRegistry] Registered new wallet ${address}`);
    return newRecord;
  }

  static getWallet(address: string): WalletRecord | undefined {
    return this.store.get(address);
  }
}
