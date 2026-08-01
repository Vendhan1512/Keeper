import { ExecutionRequest, ErrorCategory } from "../types";
import { MCPClient } from "../mcp/MCPClient";

export class KeeperHubAdapter {
  constructor(private mcpClient: MCPClient) {}

  /**
   * Adapts the standard ExecutionRequest to the specific KeeperHub MCP tool invocation.
   * Returns an executionId from the KeeperHub network.
   */
  async executeRequest(request: ExecutionRequest): Promise<{ executionId: string; data?: any }> {
    try {
      let toolName = "execute_contract_call";
      
      // Step 6: Route transfers explicitly, everything else goes to execute_contract_call
      if (request.action.toLowerCase() === "transfer") {
        toolName = "execute_transfer";
      }

      const result = await this.mcpClient.executeTool(toolName, request.parameters);
      
      let execId = "";
      if (result.content && result.content.length > 0) {
        const textContent = result.content.find((c: any) => c.type === "text")?.text;
        if (textContent) {
          try {
            const parsed = JSON.parse(textContent);
            execId = parsed.executionId || "";
          } catch (e) {
            execId = textContent; // Fallback if they return raw string
          }
        }
      }

      if (!execId || execId.includes("Mock")) {
        throw new Error("KeeperHub returned invalid or missing real executionId.");
      }

      return {
        executionId: execId,
        data: result
      };
    } catch (error: any) {
      this.handleAdapterError(error);
      throw error;
    }
  }

  /**
   * Step 5: Poll KeeperHub directly for the execution status
   */
  async checkExecutionStatus(executionId: string): Promise<{ status: string; transactionHash?: string }> {
    try {
      const result = await this.mcpClient.executeTool("get_direct_execution_status", { executionId });
      
      let status = "Pending";
      let txHash = undefined;

      if (result.content && result.content.length > 0) {
        const textContent = result.content.find((c: any) => c.type === "text")?.text;
        if (textContent) {
          try {
            const parsed = JSON.parse(textContent);
            status = parsed.status || "Pending";
            txHash = parsed.transactionHash;
          } catch (e) {
            // Unparseable
          }
        }
      }

      return { status, transactionHash: txHash };
    } catch (error: any) {
      this.handleAdapterError(error);
      throw error;
    }
  }

  private handleAdapterError(error: any) {
    let category = ErrorCategory.UNKNOWN;
    if (error.message?.includes('timeout')) category = ErrorCategory.TIMEOUT;
    else if (error.message?.includes('network')) category = ErrorCategory.NETWORK;
    else if (error.message?.includes('gas')) category = ErrorCategory.GAS;
    else if (error.message?.includes('401')) category = ErrorCategory.NETWORK;

    throw {
      category,
      message: error.message || 'Execution failed in KeeperHub MCP'
    };
  }
}
