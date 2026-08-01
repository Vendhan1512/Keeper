import type { Request, Response } from 'express';
import { buildAgentGraph } from '@keeperhub/ai';

export const analyzeWallet = async (req: Request, res: Response): Promise<any> => {
  try {
    const { wallet } = req.body;
    if (!wallet) return res.status(400).json({ error: 'Wallet address required' });

    const graph = buildAgentGraph();
    const result = await graph.invoke({ walletAddress: wallet, userRequest: "Analyze my portfolio and reduce risk" });
    
    return res.json({
      portfolio: result.portfolioData,
      risk: result.riskData,
      market: result.marketData,
      intent: result.intentData
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

export const getDecision = async (req: Request, res: Response): Promise<any> => {
  try {
    const { wallet } = req.body;
    if (!wallet) return res.status(400).json({ error: 'Wallet address required' });

    const graph = buildAgentGraph();
    const result = await graph.invoke({ walletAddress: wallet, userRequest: "Analyze my portfolio and reduce risk" });
    
    return res.json({
      decision: result.decisionData
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

export const getPlan = async (req: Request, res: Response): Promise<any> => {
  try {
    const { wallet } = req.body;
    if (!wallet) return res.status(400).json({ error: 'Wallet address required' });

    const graph = buildAgentGraph();
    const result = await graph.invoke({ walletAddress: wallet, userRequest: "Analyze my portfolio and reduce risk" });
    
    return res.json({
      plan: result.executionPlan
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};
