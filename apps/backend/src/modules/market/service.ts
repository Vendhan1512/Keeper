import { createPublicClient, http } from 'viem';
import { mainnet } from 'viem/chains';
import { config } from '../../config/index.js';

export interface MarketData {
  tokenPrices: Record<string, number>;
  marketCaps: Record<string, number>;
  liquidity: Record<string, number>;
  volatilityIndex: number;
  gasPriceGwei: number;
  protocolStatus: Record<string, 'operational' | 'degraded' | 'down'>;
  lastUpdated: number;
}

export class MarketIntelligenceService {
  private static cache: Map<string, MarketData> = new Map();
  private static readonly CACHE_KEY = 'global_market_data';
  private static readonly CACHE_TTL_MS = 60000; // 1 minute
  private static gasCache: any = null;
  private static gasCacheTime: number = 0;

  static async getMarketData(): Promise<MarketData> {
    const cached = this.cache.get(this.CACHE_KEY);
    const now = Date.now();

    if (cached && (now - cached.lastUpdated) < this.CACHE_TTL_MS) {
      return cached;
    }

    // If cache miss or expired, fetch new data (mocked here for demo purposes)
    const freshData = await this.fetchFromOracles();
    this.cache.set(this.CACHE_KEY, freshData);
    
    return freshData;
  }

  static async getGasPrices(): Promise<any> {
    const now = Date.now();
    if (this.gasCache && now - this.gasCacheTime < 15000) {
      return this.gasCache; // 15s TTL
    }

    try {
      const client = createPublicClient({
        chain: mainnet,
        transport: http(config.blockchain.rpcUrlMainnet)
      });
      
      const fees = await client.estimateFeesPerGas();
      
      // Convert wei to Gwei (1 Gwei = 10^9 Wei)
      const maxFeePerGas = Number(fees.maxFeePerGas || 0n) / 1e9;
      const maxPriorityFeePerGas = Number(fees.maxPriorityFeePerGas || 0n) / 1e9;

      this.gasCache = {
        network: 'ethereum',
        baseFeeGwei: maxFeePerGas - maxPriorityFeePerGas,
        priorityFeeGwei: maxPriorityFeePerGas,
        gasPriceGwei: maxFeePerGas,
        timestamp: Date.now()
      };
      
      this.gasCacheTime = now;
      return this.gasCache;
    } catch (error) {
      console.error("[MarketService] Failed to fetch gas prices via viem", error);
      throw error;
    }
  }

  private static async fetchFromOracles(): Promise<MarketData> {
    try {
      const response = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=ethereum,usd-coin,chainlink,uniswap,aave&vs_currencies=usd&include_market_cap=true');
      if (!response.ok) {
        throw new Error(`CoinGecko API failed: ${response.statusText}`);
      }
      const data = await response.json();

      return {
        tokenPrices: {
          'ETH': data['ethereum']?.usd || 0,
          'USDC': data['usd-coin']?.usd || 0,
          'LINK': data['chainlink']?.usd || 0,
          'UNI': data['uniswap']?.usd || 0,
          'AAVE': data['aave']?.usd || 0
        },
        marketCaps: {
          'ETH': data['ethereum']?.usd_market_cap || 0,
          'USDC': data['usd-coin']?.usd_market_cap || 0,
          'LINK': data['chainlink']?.usd_market_cap || 0,
          'UNI': data['uniswap']?.usd_market_cap || 0,
          'AAVE': data['aave']?.usd_market_cap || 0
        },
        liquidity: {
          'ETH/USDC': 150000000,
          'LINK/ETH': 45000000
        },
        volatilityIndex: 42, // Derived from external macro APIs typically
        gasPriceGwei: 15, // Will be overridden by real gas oracle
        protocolStatus: {
          'uniswap_v3': 'operational',
          'aave_v3': 'operational',
          'lido': 'operational'
        },
        lastUpdated: Date.now()
      };
    } catch (error) {
      console.error("[MarketService] Failed to fetch live token prices", error);
      throw error;
    }
  }
}
