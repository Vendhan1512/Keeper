import { AgentState } from "../state/AgentState";
import { aiLogger } from "../utils/logger";
import { MCPClient } from "../../../keeperhub/src/mcp/MCPClient";

export const plannerNode = async (state: typeof AgentState.State) => {
  const startTime = Date.now();
  aiLogger.info("PlannerNode", "Started Execution Planning via KeeperHub AI");

  if (!state.decisionData) {
    aiLogger.warn("PlannerNode", "No decision data found, returning empty plan.");
    return { executionPlan: null };
  }

  // Initialize KeeperHub MCP — requires a real kh_ API key
  const apiKey = process.env.KEEPERHUB_ORG_API_KEY;
  if (!apiKey) {
    throw new Error('FATAL: KEEPERHUB_ORG_API_KEY is not set. PlannerNode cannot connect to KeeperHub MCP.');
  }
  const mcpClient = new MCPClient({ apiKey });
  await mcpClient.initialize();
  
  // Step 11: Call search_workflows according to the documented flow
  const intentStr = `Decision: ${state.decisionData.action} - ${state.decisionData.description}`;
  aiLogger.info("PlannerNode", `Searching for workflows via KeeperHub: ${intentStr}`);

  let workflowId = "";
  try {
    const result = await mcpClient.executeTool("search_workflows", { query: intentStr });
    const payload = extractJsonPayload(result);
    // Assuming search_workflows returns an array of matching workflows or a top match
    const workflows = Array.isArray(payload) ? payload : (payload.workflows || [payload]);
    
    workflowId = workflows[0]?.workflowId || workflows[0]?.id;
    
    if (!workflowId) {
      throw new Error("KeeperHub returned no matching workflows");
    }
  } catch (e: any) {
    aiLogger.error("PlannerNode", "search_workflows failed", e);
    throw new Error(`Failed to search workflows via KeeperHub: ${e.message}`);
  }

  const duration = Date.now() - startTime;
  aiLogger.info("PlannerNode", `Completed Execution Planning. Found Workflow ID: ${workflowId}`, duration);

  return {
    executionPlan: {
      goal: state.decisionData.action,
      confidence: 99, // Delegate confidence to KeeperHub
      workflowId
    }
  };
};

function extractJsonPayload(mcpResult: any) {
  if (mcpResult.content && mcpResult.content.length > 0) {
    const textContent = mcpResult.content.find((c: any) => c.type === "text")?.text;
    if (textContent) {
      try {
        return JSON.parse(textContent);
      } catch {
        return { id: textContent };
      }
    }
  }
  return {};
}
