import { AgentState } from "../state/AgentState";
import { aiLogger } from "../utils/logger";
import { MPPService, PremiumDataRequest } from "../../../keeperhub/src/payments/MPPService";
import { createPublicClient, http, erc20Abi, formatEther, formatUnits } from 'viem';
import { mainnet } from 'viem/chains';

const client = createPublicClient({
  chain: mainnet,
  transport: http('https://eth.llamarpc.com')
});

const TOKENS: Record<string, `0x${string}`> = {
  "USDC": "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
  "UNI": "0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984",
  "LINK": "0x514910771AF9Ca656af840dff83E8264EcF986CA",
  "AAVE": "0x7Fc66500c84A76Ad7e9c93437bFc5Ac33E2DDaE9"
};

const DECIMALS: Record<string, number> = {
  "USDC": 6,
  "UNI": 18,
  "LINK": 18,
  "AAVE": 18
};

export const contextNode = async (state: typeof AgentState.State) => {
  const startTime = Date.now();
  aiLogger.info("ContextNode", "Started Context Collection");
  
  let balances: Record<string, number> = {};
  
  if (state.walletAddress && state.walletAddress.startsWith('0x') && state.walletAddress.length === 42) {
    try {
      const address = state.walletAddress as `0x${string}`;
      
      // Fetch Real ETH Balance
      const ethBal = await client.getBalance({ address });
      if (ethBal > 0n) {
        balances["ETH"] = parseFloat(formatEther(ethBal));
      }
      
      // Fetch Real ERC20 Balances
      for (const [symbol, contractAddress] of Object.entries(TOKENS)) {
        const bal = await client.readContract({
          address: contractAddress,
          abi: erc20Abi,
          functionName: 'balanceOf',
          args: [address]
        });
        if (bal > 0n) {
          balances[symbol] = parseFloat(formatUnits(bal, DECIMALS[symbol]));
        }
      }
    } catch (e) {
      aiLogger.error("ContextNode", "Failed to fetch on-chain balances", e);
    }
  }

  const mppService = new MPPService();
  
  aiLogger.info("ContextNode", "Initiating MPP payment for premium market sentiment data...");
  const premiumDataReq: PremiumDataRequest = {
    providerId: "OracleSentimentNet",
    endpoint: "https://oracle.sentiment.net/v1/analyze"
  };
  
  const premiumDataRes = await mppService.payAndFetchData(premiumDataReq);
  aiLogger.info("ContextNode", `MPP Payment Successful. Receipt: ${premiumDataRes.receipt}`);

  const contextData = {
    wallet: state.walletAddress || null,
    balances,
    network: "Ethereum",
    chain: "mainnet",
    tokenList: Object.keys(balances),
    recentTransactions: [],
    gasPrice: "35 gwei",
    currentTime: new Date().toISOString(),
    premiumMarketInsight: premiumDataRes.data.insight
  };

  const duration = Date.now() - startTime;
  aiLogger.info("ContextNode", "Completed Context Collection", duration);

  return {
    contextData
  };
};
