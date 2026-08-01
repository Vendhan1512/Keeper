import { createPublicClient, http, fallback, PublicClient } from 'viem';
import { mainnet } from 'viem/chains';

export class ViemConfig {
  /**
   * Retrieves a viem PublicClient for Ethereum Mainnet.
   * Uses the provided RPC URL if available, otherwise falls back to reliable public endpoints.
   */
  static getPublicClient(rpcUrl?: string): PublicClient {
    return createPublicClient({
      chain: mainnet,
      transport: rpcUrl 
        ? http(rpcUrl) 
        : fallback([
            http('https://eth.llamarpc.com'), 
            http('https://cloudflare-eth.com')
          ]),
    }) as PublicClient;
  }
}
