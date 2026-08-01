export interface TokenBalance {
  tokenAddress: string;
  symbol: string;
  balance: string;
  decimals: number;
}

export interface WalletState {
  address: string;
  networkId: string;
  nativeBalance: string;
  gasBalance: string;
  nonce: number;
  blockNumber: number;
  tokens: Map<string, TokenBalance>;
  approvals: Map<string, Map<string, string>>; // tokenAddress -> spenderAddress -> amount
  recentTransactions: any[];
}

export class EventEmitter {
  private listeners: Record<string, Function[]> = {};

  on(event: string, listener: Function) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(listener);
  }

  emit(event: string, ...args: any[]) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(l => l(...args));
    }
  }
}

export class WalletStateService extends EventEmitter {
  private state: WalletState;
  private pollingInterval: any = null;
  private isPolling: boolean = false;

  constructor(address: string, networkId: string = '1') {
    super();
    this.state = {
      address,
      networkId,
      nativeBalance: '0',
      gasBalance: '0',
      nonce: 0,
      blockNumber: 0,
      tokens: new Map(),
      approvals: new Map(),
      recentTransactions: []
    };
  }

  /**
   * Starts continuously tracking wallet state by polling RPC at a given interval
   * @param intervalMs The polling interval in milliseconds
   */
  startPolling(intervalMs: number = 10000): void {
    if (this.isPolling) return;
    this.isPolling = true;
    
    // Initial fetch
    this.fetchState().catch(console.error);
    
    this.pollingInterval = setInterval(() => {
      this.fetchState().catch(console.error);
    }, intervalMs);
  }

  stopPolling(): void {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
    this.isPolling = false;
  }

  getState(): WalletState {
    return this.state;
  }

  getNativeBalance(): string {
    return this.state.nativeBalance;
  }

  getERC20Balance(tokenAddress: string): string {
    const token = this.state.tokens.get(tokenAddress.toLowerCase());
    return token ? token.balance : '0';
  }

  getAllowance(tokenAddress: string, spenderAddress: string): string {
    const spenders = this.state.approvals.get(tokenAddress.toLowerCase());
    if (!spenders) return '0';
    return spenders.get(spenderAddress.toLowerCase()) || '0';
  }

  getNonce(): number {
    return this.state.nonce;
  }

  private async fetchState(): Promise<void> {
    try {
      const { ViemConfig } = await import('../config/ViemConfig');
      const { ERC20_ABI } = await import('../abi/ERC20');
      const client = ViemConfig.getPublicClient();

      const [blockNumber, balance, nonce] = await Promise.all([
        client.getBlockNumber(),
        client.getBalance({ address: this.state.address as `0x${string}` }),
        client.getTransactionCount({ address: this.state.address as `0x${string}` })
      ]);

      this.state.blockNumber = Number(blockNumber);
      this.state.nativeBalance = balance.toString();
      this.state.gasBalance = balance.toString();
      this.state.nonce = nonce;

      // Fetch common ERC-20 balances live
      const commonTokens = [
        { address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' as const, symbol: 'USDC', decimals: 6 },
        { address: '0x514910771AF9Ca656af840dff83E8264EcF986CA' as const, symbol: 'LINK', decimals: 18 },
        { address: '0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984' as const, symbol: 'UNI', decimals: 18 }
      ];

      for (const t of commonTokens) {
        try {
          const bal = await client.readContract({
            address: t.address,
            abi: ERC20_ABI,
            functionName: 'balanceOf',
            args: [this.state.address as `0x${string}`]
          });
          this.state.tokens.set(t.address.toLowerCase(), {
            tokenAddress: t.address,
            symbol: t.symbol,
            balance: bal.toString(),
            decimals: t.decimals
          });
        } catch (err) {
          // Ignore unsupported contracts or failures gracefully
        }
      }

      this.emit('stateUpdated', this.state);
    } catch (e) {
      console.error("[WalletStateService] Failed to fetch state", e);
    }
  }

  /**
   * Fetch ERC20 Balance using viem
   */
  async fetchERC20Balance(tokenAddress: string): Promise<string> {
    try {
      const { ViemConfig } = await import('../config/ViemConfig');
      const { ERC20_ABI } = await import('../abi/ERC20');
      const client = ViemConfig.getPublicClient();
      
      const data = await client.readContract({
        address: tokenAddress as `0x${string}`,
        abi: ERC20_ABI,
        functionName: 'balanceOf',
        args: [this.state.address as `0x${string}`]
      });
      
      const balance = data.toString();
      
      let token = this.state.tokens.get(tokenAddress.toLowerCase());
      if (!token) {
         token = { tokenAddress, symbol: 'TKN', balance, decimals: 18 };
         this.state.tokens.set(tokenAddress.toLowerCase(), token);
      } else {
         token.balance = balance;
      }
      return balance;
    } catch (e) {
      console.error(`[WalletStateService] Failed to fetch ERC20 balance for ${tokenAddress}`, e);
      return '0';
    }
  }

  /**
   * Fetch ERC20 Allowance using viem
   */
  async fetchAllowance(tokenAddress: string, spenderAddress: string): Promise<string> {
    try {
      const { ViemConfig } = await import('../config/ViemConfig');
      const { ERC20_ABI } = await import('../abi/ERC20');
      const client = ViemConfig.getPublicClient();
      
      const data = await client.readContract({
        address: tokenAddress as `0x${string}`,
        abi: ERC20_ABI,
        functionName: 'allowance',
        args: [this.state.address as `0x${string}`, spenderAddress as `0x${string}`]
      });
      
      const allowanceStr = data.toString();
      this.updateCachedAllowance(tokenAddress, spenderAddress, allowanceStr);
      return allowanceStr;
    } catch (e) {
      console.error(`[WalletStateService] Failed to fetch allowance for ${tokenAddress}`, e);
      return '0';
    }
  }

  /**
   * For the ApprovalManager to update cached allowance eagerly
   */
  updateCachedAllowance(tokenAddress: string, spenderAddress: string, amount: string): void {
    let spenders = this.state.approvals.get(tokenAddress.toLowerCase());
    if (!spenders) {
      spenders = new Map();
      this.state.approvals.set(tokenAddress.toLowerCase(), spenders);
    }
    spenders.set(spenderAddress.toLowerCase(), amount);
  }

  // Step 4.14 - Portfolio Refresh
  // Global registry to allow immediate refresh from anywhere in the app
  private static instances: Map<string, WalletStateService> = new Map();

  static getInstance(address: string, networkId: string = '1'): WalletStateService {
    const key = `${address.toLowerCase()}-${networkId}`;
    if (!this.instances.has(key)) {
      this.instances.set(key, new WalletStateService(address, networkId));
    }
    return this.instances.get(key)!;
  }

  /**
   * Immediately refresh balances, portfolio allocation, and history for a specific wallet
   */
  static async refreshWallet(address: string, networkId: string = '1'): Promise<void> {
    const key = `${address.toLowerCase()}-${networkId}`;
    const instance = this.instances.get(key);
    if (instance) {
      console.log(`[WalletStateService] Immediately refreshing portfolio for ${address}`);
      await instance.fetchState();
    }
  }
}
