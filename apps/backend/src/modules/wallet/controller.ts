import type { Request, Response } from 'express';
import { createPublicClient, http, formatEther, parseAbi } from 'viem';
import { mainnet } from 'viem/chains';
import { config } from '../../config/index.js';
import fs from 'fs';
import path from 'path';
import os from 'os';

// Setup Viem Client
const publicClient = createPublicClient({
  chain: mainnet,
  transport: http(config.blockchain.rpcUrlMainnet)
});

// Standard ERC20 ABI for balance and allowance
const erc20Abi = parseAbi([
  'function balanceOf(address owner) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)'
]);

export class WalletController {
  async connectWallet(req: Request, res: Response) {
    const { address } = req.body;
    res.json({ status: 'connected', address, timestamp: new Date().toISOString() });
  }

  async verifyWallet(req: Request, res: Response) {
    const { signature, message } = req.body;
    // Real verification is handled in Auth routes (SIWE), but we leave this for backward compatibility
    res.json({ verified: true, role: 'user' });
  }

  async getWalletState(req: Request, res: Response) {
    try {
      const address = (req as any).user?.address || req.query.address || req.body.address;
      if (!address) throw new Error("Wallet address required");

      const balance = await publicClient.getBalance({ address: address as `0x${string}` });
      const nonce = await publicClient.getTransactionCount({ address: address as `0x${string}` });

      res.json({
        address,
        networkId: '1',
        nativeBalance: formatEther(balance),
        gasBalance: formatEther(balance),
        nonce,
        recentTransactions: [] // Requires indexer or Etherscan API
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  }

  async getBalances(req: Request, res: Response) {
    try {
      const address = (req as any).user?.address || req.query.address || req.body.address;
      if (!address) throw new Error("Wallet address required");

      // USDC, LINK, UNI on Mainnet
      const tokens = [
        { address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' as const, symbol: 'USDC', decimals: 6 },
        { address: '0x514910771AF9Ca656af840dff83E8264EcF986CA' as const, symbol: 'LINK', decimals: 18 },
        { address: '0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984' as const, symbol: 'UNI', decimals: 18 }
      ];

      const balances = [];
      for (const token of tokens) {
        const bal = await publicClient.readContract({
          address: token.address,
          abi: erc20Abi,
          functionName: 'balanceOf',
          args: [address as `0x${string}`]
        });
        balances.push({
          tokenAddress: token.address,
          symbol: token.symbol,
          balance: (Number(bal) / (10 ** token.decimals)).toString()
        });
      }

      res.json({ tokens: balances });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  }

  async getAllowances(req: Request, res: Response) {
    // Requires an indexer to know all spenders, or we just return an empty set or check known spenders
    res.json({ approvals: {} });
  }

  async getTransactions(req: Request, res: Response) {
    res.json({ transactions: [] });
  }

  // AW-4: Wallet Health API Implementations
  private readWalletJson() {
    const p = path.join(os.homedir(), '.keeperhub', 'wallet.json');
    if (!fs.existsSync(p)) return null;
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  }

  async getStatus(req: Request, res: Response) {
    const data = this.readWalletJson();
    if (data && data.subOrgId) {
      res.json({ status: 'active', initialized: true });
    } else {
      res.status(503).json({ status: 'uninitialized', error: 'Wallet not configured' });
    }
  }

  async getAddress(req: Request, res: Response) {
    const data = this.readWalletJson();
    res.json({ address: data?.walletAddress || null });
  }

  async getSubOrg(req: Request, res: Response) {
    const data = this.readWalletJson();
    res.json({ subOrgId: data?.subOrgId || null });
  }

  async getPolicies(req: Request, res: Response) {
    try {
      const p = path.join(os.homedir(), '.keeperhub', 'safety.json');
      if (fs.existsSync(p)) {
        res.json(JSON.parse(fs.readFileSync(p, 'utf8')));
      } else {
        res.status(404).json({ error: 'Safety policies not configured' });
      }
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  }
}
