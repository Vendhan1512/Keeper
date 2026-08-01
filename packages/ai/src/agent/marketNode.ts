import { AgentState, MarketSnapshotOutput } from "../state/AgentState";
import { aiLogger } from "../utils/logger";
import axios from "axios";
import { createPublicClient, http, formatGwei } from 'viem';
import { mainnet } from 'viem/chains';

const client = createPublicClient({
  chain: mainnet,
  transport: http('https://eth.llamarpc.com')
});

export const marketNode = async (state: typeof AgentState.State) => {
  const startTime = Date.now();
  aiLogger.info("MarketNode", "Started Market Snapshot");
  
  let marketData: MarketSnapshotOutput;
  let attempts = 0;
  const maxRetries = 2;

  while (attempts <= maxRetries) {
    try {
      attempts++;
      
      if (state.userRequest === "test_gas_fail") throw new Error("Forced Gas API Timeout");

      // Parallel data fetching
      const [cgRes, fnGreedRes, gasPriceRes, llamaRes] = await Promise.allSettled([
        axios.get("https://api.coingecko.com/api/v3/simple/price?ids=ethereum,bitcoin&vs_currencies=usd&include_24hr_change=true"),
        axios.get("https://api.alternative.me/fng/"),
        client.getGasPrice(),
        axios.get("https://api.llama.fi/protocol/uniswap")
      ]);

      if (cgRes.status === "rejected") throw new Error("CoinGecko API Timeout");

      const cgData = cgRes.value.data;
      const ethPrice = cgData.ethereum?.usd || 0;
      const btcPrice = cgData.bitcoin?.usd || 0;
      const change24h = cgData.ethereum?.usd_24h_change || 0;
      
      const fearAndGreedIndex = fnGreedRes.status === 'fulfilled' && fnGreedRes.value.data.data?.[0]?.value 
        ? parseInt(fnGreedRes.value.data.data[0].value) 
        : 50;
        
      const gasPrice = gasPriceRes.status === 'fulfilled' 
        ? parseFloat(formatGwei(gasPriceRes.value)) 
        : 25;

      const protocolStatus = llamaRes.status === 'fulfilled' 
        ? { name: "Uniswap", tvl: llamaRes.value.data.tvl }
        : { name: "Uniswap", tvl: 0 };

      marketData = {
        ethPrice,
        btcPrice,
        fearAndGreedIndex,
        gasPrice,
        change24h,
        protocolStatus
      };
      
      break; 
    } catch (error: any) {
      aiLogger.warn("MarketNode", `Attempt ${attempts} failed: ${error.message}`);
      if (attempts > maxRetries) {
        aiLogger.error("MarketNode", "All retries failed. Utilizing fallback data.", error);
        marketData = {
          ethPrice: 0,
          btcPrice: 0,
          fearAndGreedIndex: 50,
          gasPrice: 50,
          change24h: 0,
          protocolStatus: { name: "Uniswap", tvl: 0 }
        };
      } else {
        await new Promise(res => setTimeout(res, 500)); 
      }
    }
  }

  const duration = Date.now() - startTime;
  aiLogger.info("MarketNode", "Completed Market Snapshot", duration);

  return {
    marketData: marketData!
  };
};
