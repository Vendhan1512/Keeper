import { loadConfig } from "../config";
import { KeeperHubConfig, ExecutionRequest } from "../types";
import { clientLogger } from "../utils/logger";
import { MCPClient } from "../mcp/MCPClient";
import { ExecutionEngine, ExecutionTracker } from "../execution";

/**
 * KeeperHubClient — The primary entry point for all KeeperHub operations.
 *
 * Authentication model:
 *   Authentication is NOT a separate step. The kh_ API key is sent as a
 *   Bearer token in the Authorization header on every MCP SSE connection.
 *   The MCP SDK handles this transparently via SSEClientTransport.
 *
 *   There is no fake authenticate() method. Instead, call connectMCP() which
 *   establishes a real authenticated SSE connection to the KeeperHub MCP server.
 *   If the key is invalid or missing, the connection throws immediately.
 *
 *   To verify connectivity before submitting work, call verifyConnection().
 */
export class KeeperHubClient {
  private config: KeeperHubConfig;
  private isConnected: boolean = false;
  public mcp: MCPClient;
  public execution: ExecutionEngine;

  constructor(customConfig?: Partial<KeeperHubConfig>) {
    this.config = { ...loadConfig(), ...customConfig };

    if (!this.config.apiKey || this.config.apiKey.trim() === '') {
      throw new Error(
        'FATAL: KeeperHubClient requires a valid kh_ API key. ' +
        'Set KEEPERHUB_ORG_API_KEY in your environment.'
      );
    }

    this.mcp = new MCPClient(this.config);
    this.execution = new ExecutionEngine(this.mcp);
  }

  /**
   * Establishes the authenticated SSE connection to the KeeperHub MCP server.
   *
   * The kh_ API key is passed as `Authorization: Bearer <key>` in the transport headers.
   * If the key is invalid, the MCP SDK will throw a connection error here.
   * There is no simulated sleep, no isAuthenticated flag manipulation.
   *
   * @throws Error if the MCP server is unreachable or the key is rejected.
   */
  async connectMCP(): Promise<void> {
    clientLogger.info('[KeeperHubClient] Connecting to KeeperHub MCP server...');
    await this.mcp.initialize();
    this.isConnected = true;
    clientLogger.info('[KeeperHubClient] MCP connection established.');
  }

  /**
   * Verifies the MCP connection is live by listing available tools.
   * This is a lightweight health check — call it after connectMCP() to
   * confirm the kh_ key is accepted and tools are discoverable.
   *
   * @returns The list of available tools from the KeeperHub MCP server.
   * @throws Error if not connected or if the tool listing fails.
   */
  async verifyConnection(): Promise<{ connected: boolean; toolCount: number; tools: string[] }> {
    if (!this.isConnected) {
      throw new Error('[KeeperHubClient] Not connected. Call connectMCP() first.');
    }

    const tools = await this.mcp.getTools();
    const toolNames = tools.map((t: any) => t.name);

    clientLogger.info(`[KeeperHubClient] Connection verified. ${toolNames.length} tools available: ${toolNames.join(', ')}`);

    return {
      connected:  true,
      toolCount:  toolNames.length,
      tools:      toolNames,
    };
  }

  /**
   * Returns the list of tools discovered from the live MCP server.
   * Requires an active connection.
   */
  getAvailableTools() {
    if (!this.isConnected) {
      throw new Error('[KeeperHubClient] Not connected. Call connectMCP() first.');
    }
    return this.mcp.toolRegistry.getAvailableTools();
  }

  /**
   * Submits an execution request through the KeeperHub state machine.
   * Requires an active MCP connection.
   */
  async submitExecution(request: ExecutionRequest): Promise<ExecutionTracker> {
    if (!this.isConnected) {
      throw new Error('[KeeperHubClient] Not connected. Call connectMCP() before submitting executions.');
    }
    return this.execution.execute(request);
  }
}
