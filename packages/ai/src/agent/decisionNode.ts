import { ChatOpenAI } from "@langchain/openai";
import { AgentState } from "../state/AgentState";
import { DECISION_SYSTEM_PROMPT } from "../prompts/decision";
import { aiLogger } from "../utils/logger";
import { z } from "zod";

const decisionSchema = z.object({
  action: z.string(),
  description: z.string(),
  reasoning: z.string()
});

export const decisionNode = async (state: typeof AgentState.State) => {
  const startTime = Date.now();
  aiLogger.info("DecisionNode", "Started Decision Formulation");

  const llm = new ChatOpenAI({
    modelName: "gpt-4-turbo",
    temperature: 0,
  }).withStructuredOutput(decisionSchema, { name: "decision_engine" });

  const inputPayload = {
    intent: state.intentData,
    portfolio: state.portfolioData,
    risk: state.riskData,
    market: state.marketData,
    recentDecisions: state.previousDecisions,
    activeStrategy: state.activeStrategy
  };

  const result = await llm.invoke([
    { role: "system", content: DECISION_SYSTEM_PROMPT },
    { role: "user", content: JSON.stringify(inputPayload, null, 2) }
  ]);

  const duration = Date.now() - startTime;
  aiLogger.info("DecisionNode", "Completed Decision Formulation", duration);

  return {
    decisionData: result
  };
};
