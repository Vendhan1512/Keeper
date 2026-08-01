import { BaseMessage } from "@langchain/core/messages";
import { Annotation } from "@langchain/langgraph";

export interface IntentOutput {
  intent: string;
  confidence: number;
  entities: Record<string, any>;
  goal: string;
}

export interface ContextOutput {
  wallet: string | null;
  balances: Record<string, string>;
  network: string | null;
  chain: string | null;
  tokenList: string[];
  recentTransactions: any[];
  gasPrice: string | null;
  currentTime: string;
}

export interface PortfolioOutput {
  totalValue: number;
  assets: Record<string, { amount: number; percentage: number; value: number }>;
  largestPosition: string;
  profit: number;
  loss: number;
  exposure: Record<string, number>;
  diversificationScore: number;
}

export interface RiskOutput {
  riskScore: number;
  riskLevel: "Low Risk" | "Medium Risk" | "High Risk";
  warnings: string[];
  recommendations: string[];
}

export interface MarketSnapshotOutput {
  ethPrice: number;
  btcPrice: number;
  fearAndGreedIndex: number;
  gasPrice: number;
  change24h: number;
  protocolStatus?: { name: string; tvl: number };
}

export interface DecisionOutput {
  action: string;
  description: string;
  reasoning: string;
}

export interface ExecutionPlanOutput {
  goal: string;
  confidence: number;
  tool_calls: any[];
}

export const AgentState = Annotation.Root({
  userRequest: Annotation<string>(),
  walletAddress: Annotation<string | null>(),
  currentPortfolio: Annotation<any>(),
  riskLevel: Annotation<string>(),
  marketSnapshot: Annotation<any>(),
  executionGoal: Annotation<string | null>(),
  previousDecisions: Annotation<any[]>({
    reducer: (state, update) => state.concat(update),
    default: () => [],
  }),
  memory: Annotation<BaseMessage[]>({
    reducer: (state, update) => state.concat(update),
    default: () => [],
  }),
  executionPlan: Annotation<ExecutionPlanOutput | null>({
    reducer: (state, update) => update,
    default: () => null,
  }),
  intentData: Annotation<IntentOutput | null>(),
  contextData: Annotation<ContextOutput | null>(),
  portfolioData: Annotation<PortfolioOutput | null>(),
  riskData: Annotation<RiskOutput | null>(),
  marketData: Annotation<MarketSnapshotOutput | null>(),
  decisionData: Annotation<DecisionOutput | null>(),
  executionResults: Annotation<any[]>(),
  activeStrategy: Annotation<any | null>(),
});
