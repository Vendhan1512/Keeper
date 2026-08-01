import { StateGraph, START, END } from "@langchain/langgraph";
import { AgentState } from "../state/AgentState";
import { intentNode } from "../agent/intentNode";
import { contextNode } from "../agent/contextNode";
import { marketNode } from "../agent/marketNode";
import { portfolioNode } from "../agent/portfolioNode";
import { riskNode } from "../agent/riskNode";
import { decisionNode } from "../agent/decisionNode";
import { plannerNode } from "../agent/plannerNode";
import { executionNode } from "../agent/executionNode";

// Graph Builder
export const buildAgentGraph = () => {
  const workflow = new StateGraph(AgentState)
    .addNode("intent", intentNode)
    .addNode("context", contextNode)
    .addNode("market", marketNode)
    .addNode("portfolio", portfolioNode)
    .addNode("risk", riskNode)
    .addNode("decision", decisionNode)
    .addNode("planner", plannerNode)
    .addNode("execution", executionNode)
    
    // Linear edge flow as requested
    .addEdge(START, "intent")
    .addEdge("intent", "context")
    .addEdge("context", "market")
    .addEdge("market", "portfolio")
    .addEdge("portfolio", "risk")
    .addEdge("risk", "decision")
    .addEdge("decision", "planner")
    .addEdge("planner", "execution")
    .addEdge("execution", END);

  return workflow.compile();
};
