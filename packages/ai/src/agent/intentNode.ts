import { ChatOpenAI } from "@langchain/openai";
import { AgentState } from "../state/AgentState";
import { INTENT_SYSTEM_PROMPT } from "../prompts/system";
import { aiLogger } from "../utils/logger";
import { z } from "zod";

const intentSchema = z.object({
  intent: z.enum([
    "Swap Token", 
    "Transfer Funds", 
    "Stake", 
    "Unstake", 
    "Analyze Portfolio", 
    "Reduce Risk", 
    "Claim Rewards", 
    "Bridge Assets",
    "Unknown"
  ]),
  confidence: z.number().min(0).max(100),
  entities: z.record(z.any()),
  goal: z.string()
});

export const intentNode = async (state: typeof AgentState.State) => {
  const startTime = Date.now();
  aiLogger.info("IntentNode", "Started Intent Analysis");
  
  const llm = new ChatOpenAI({
    modelName: "gpt-4-turbo",
    temperature: 0,
  }).withStructuredOutput(intentSchema, { name: "intent_analyzer" });

  const result = await llm.invoke([
    {
      role: "system",
      content: INTENT_SYSTEM_PROMPT
    },
    {
      role: "user",
      content: state.userRequest || "No request provided."
    }
  ]);

  const duration = Date.now() - startTime;
  aiLogger.info("IntentNode", "Completed Intent Analysis", duration);

  return {
    intentData: result
  };
};
