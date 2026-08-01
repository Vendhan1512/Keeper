export interface ExecutionContext {
  wallet: string;
  chain: string;
  currentBlock: number;
  gasPrice: string;
  nonce: number;
  executionTime: string;
  retryCount: number;
  correlationId: string;
}

import { createPublicClient, http } from 'viem';
import { mainnet } from 'viem/chains';
import { config } from '../../config/index.js';

const publicClient = createPublicClient({
  chain: mainnet,
  transport: http(config.blockchain.rpcUrlMainnet)
});

export class ExecutionContextFactory {
  /**
   * Generates a rigid execution context immediately prior to dispatch (Step 2.7)
   */
  static async build(wallet: string, chain: string): Promise<ExecutionContext> {
    const [blockNumber, nonce, gasPrice] = await Promise.all([
      publicClient.getBlockNumber(),
      publicClient.getTransactionCount({ address: wallet as `0x${string}` }),
      publicClient.getGasPrice()
    ]);

    return {
      wallet,
      chain,
      currentBlock: Number(blockNumber),
      gasPrice: gasPrice.toString(),
      nonce,
      executionTime: new Date().toISOString(),
      retryCount: 0,
      correlationId: `ctx_${Date.now()}`
    };
  }
}
