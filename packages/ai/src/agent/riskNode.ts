import { AgentState } from "../state/AgentState";
import { aiLogger } from "../utils/logger";

export const riskNode = async (state: typeof AgentState.State) => {
  const startTime = Date.now();
  aiLogger.info("RiskNode", "Started Risk Evaluation");
  
  const portfolio = state.portfolioData;
  const warnings: string[] = [];
  const recommendations: string[] = [];
  let riskScore = 0;

  if (portfolio) {
    if (portfolio.assets["ETH"] && portfolio.assets["ETH"].percentage > 70) {
      warnings.push("High Risk: ETH exposure exceeds 70%.");
      recommendations.push("Consider diversifying some ETH holdings.");
      riskScore += 40;
    }

    const stablePercentage = portfolio.assets["USDC"]?.percentage || 0;
    if (stablePercentage < 10) {
      warnings.push("Liquidity Warning: Stablecoin reserves are below 10%.");
      recommendations.push("Increase stablecoin allocation to maintain liquidity.");
      riskScore += 30;
    }

    for (const [token, data] of Object.entries(portfolio.assets)) {
      if (data.percentage > 80) {
        warnings.push(`Concentration Risk: ${token} represents > 80% of the portfolio.`);
        recommendations.push(`Reduce ${token} concentration to mitigate single-asset risk.`);
        riskScore += 30;
      }
    }
  }

  let riskLevel: "Low Risk" | "Medium Risk" | "High Risk" = "Low Risk";
  if (riskScore >= 70) riskLevel = "High Risk";
  else if (riskScore >= 40) riskLevel = "Medium Risk";

  const riskData = {
    riskScore: Math.min(riskScore, 100),
    riskLevel,
    warnings,
    recommendations
  };

  const duration = Date.now() - startTime;
  aiLogger.info("RiskNode", "Completed Risk Evaluation", duration);

  return {
    riskData
  };
};
