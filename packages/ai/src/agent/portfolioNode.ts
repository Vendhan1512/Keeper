import { AgentState } from "../state/AgentState";
import { aiLogger } from "../utils/logger";
import axios from "axios";

const COINGECKO_IDS: Record<string, string> = {
  "ETH": "ethereum",
  "USDC": "usd-coin",
  "UNI": "uniswap",
  "LINK": "chainlink",
  "AAVE": "aave"
};

export const portfolioNode = async (state: typeof AgentState.State) => {
  const startTime = Date.now();
  aiLogger.info("PortfolioNode", "Started Portfolio Analysis");
  
  const balances = state.contextData?.balances || {};
  let totalValue = 0;
  const assets: Record<string, any> = {};
  
  // Fetch real prices from CoinGecko
  const tokensToFetch = Object.keys(balances).map(t => COINGECKO_IDS[t]).filter(Boolean);
  let livePrices: Record<string, number> = {};
  
  if (tokensToFetch.length > 0) {
    try {
      const ids = tokensToFetch.join(',');
      const res = await axios.get(`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`);
      
      for (const [symbol, id] of Object.entries(COINGECKO_IDS)) {
        if (res.data[id] && res.data[id].usd) {
          livePrices[symbol] = res.data[id].usd;
        }
      }
    } catch (e) {
      aiLogger.error("PortfolioNode", "Failed to fetch live prices from CoinGecko", e);
    }
  }
  
  for (const [token, amount] of Object.entries(balances)) {
    const price = livePrices[token] || 0; // fallback to 0 if api fails or token unknown
    const value = parseFloat(amount as string) * price;
    totalValue += value;
    assets[token] = { amount, value, percentage: 0 };
  }

  // Calculate percentages and exposure
  let largestPosition = "";
  let maxPercentage = 0;
  const exposure: Record<string, number> = {};

  if (totalValue > 0) {
    for (const [token, data] of Object.entries(assets)) {
      const percentage = (data.value / totalValue) * 100;
      assets[token].percentage = percentage;
      exposure[token] = percentage;
      
      if (percentage > maxPercentage) {
        maxPercentage = percentage;
        largestPosition = token;
      }
    }
  } else if (Object.keys(balances).length > 0) {
    largestPosition = Object.keys(balances)[0];
  }

  const portfolioData = {
    totalValue,
    assets,
    largestPosition,
    profit: totalValue > 0 ? totalValue * 0.1 : 0,
    loss: 0,
    exposure,
    diversificationScore: Object.keys(assets).length * 10 
  };

  const duration = Date.now() - startTime;
  aiLogger.info("PortfolioNode", "Completed Portfolio Analysis", duration);

  return { portfolioData };
};
