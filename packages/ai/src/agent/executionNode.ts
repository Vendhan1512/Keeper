import { AgentState } from "../state/AgentState";
import { aiLogger } from "../utils/logger";
import { MCPClient } from "../../../keeperhub/src/mcp/MCPClient";

export const executionNode = async (state: typeof AgentState.State) => {
  const startTime = Date.now();
  aiLogger.info("ExecutionNode", "Started Tool Call Execution");

  if (!state.executionPlan || !state.executionPlan.workflowId) {
    aiLogger.warn("ExecutionNode", "No workflowId found in execution plan.");
    return {};
  }

  const apiKey = process.env.KEEPERHUB_ORG_API_KEY;
  if (!apiKey) {
    throw new Error('FATAL: KEEPERHUB_ORG_API_KEY is not set. ExecutionNode cannot connect to KeeperHub MCP.');
  }
  const mcpClient = new MCPClient({ apiKey });
  await mcpClient.initialize();

  const results = [];
  const workflowId = state.executionPlan.workflowId;

  aiLogger.info("ExecutionNode", `Executing workflow: ${workflowId}`);
  let executionId = "";

  try {
    // 2. Validate Workflow (Step 13)
    await mcpClient.executeTool("validate_workflow", { workflowId });
    aiLogger.info("ExecutionNode", `Workflow validated successfully`);

    // 3. Execute Workflow via call_workflow (AW-11 flow)
    // The KeeperHub Wallet natively intercepts any 402/x402 challenges from this call and settles them!
    const execResult = await mcpClient.executeTool("call_workflow", { workflowId });
    const execPayload = extractJsonPayload(execResult);
    executionId = execPayload.executionId || execPayload.id;

    if (!executionId) throw new Error("Failed to start workflow execution");
    aiLogger.info("ExecutionNode", `Execution started: ${executionId}`);

    // 4. Poll get_execution (or get_direct_execution_status)
    let isConfirmed = false;
    let finalHash = "";
    while (!isConfirmed) {
      const statusResult = await mcpClient.executeTool("get_execution", { executionId });
      const statusPayload = extractJsonPayload(statusResult);
      
      if (statusPayload.status === "Confirmed" || statusPayload.status === "Completed") {
        isConfirmed = true;
        finalHash = statusPayload.transactionHash || statusPayload.receipt?.transactionHash;
        if (!finalHash) {
          throw new Error(`KeeperHub did not return a valid transaction hash for execution ${executionId}`);
        }
        results.push({ tool: "KeeperHubWorkflow", success: true, transactionHash: finalHash });
      } else if (statusPayload.status === "Failed") {
        throw new Error(`Workflow execution failed: ${statusPayload.error}`);
      } else {
        await new Promise(r => setTimeout(r, 2000));
      }
    }
  } catch (e: any) {
    aiLogger.error("ExecutionNode", `Workflow failed`, e);
    results.push({ tool: "KeeperHubWorkflow", success: false, error: e.message });
  }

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

  const duration = Date.now() - startTime;
  aiLogger.info("ExecutionNode", "Completed Tool Call Execution", duration);

  return {
    executionResults: results
  };
};
