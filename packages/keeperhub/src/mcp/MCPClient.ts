import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
import { KeeperHubConfig } from "../types";
import { clientLogger } from "../utils/logger";

/**
 * MCPClient — Official KeeperHub MCP Integration Layer
 *
 * This is the ONLY path through which the application communicates with KeeperHub.
 * No wrapper invents responses. Every method either:
 *   (a) passes the real response from the MCP server back to the caller, or
 *   (b) throws a real error from the SDK if the call fails.
 *
 * Authentication:
 *   The kh_ API key is sent as `Authorization: Bearer <key>` in the SSE
 *   transport headers on every connection. The MCP SDK handles this.
 *   There is no separate auth step.
 *
 * Flow:
 *   initialize() → SSEClientTransport → https://app.keeperhub.com/mcp
 *        ↓
 *   listTools()  → real tool definitions from KeeperHub
 *        ↓
 *   callTool()   → real execution, real response, real errors
 */
export class MCPClient {
  private client: Client;
  private isInitialized: boolean = false;
  private cachedTools: any[] = [];

  // Exposed so KeeperHubClient can call getAvailableTools()
  public readonly toolRegistry = {
    getAvailableTools: () => this.cachedTools,
  };

  constructor(private config: KeeperHubConfig) {
    // Require a real kh_ key before constructing anything
    if (!config.apiKey || config.apiKey.trim() === '') {
      throw new Error(
        '[MCPClient] Cannot initialize: apiKey is empty. ' +
        'Set KEEPERHUB_ORG_API_KEY to a valid kh_ key.'
      );
    }

    this.client = new Client(
      { name: 'keeperhub-agent', version: '1.0.0' },
      { capabilities: {} }
    );
  }

  /**
   * Establishes the authenticated SSE connection to the KeeperHub MCP server.
   *
   * - The Bearer token is the kh_ key from config.
   * - The MCP server will reject the connection with an error if the key is invalid.
   * - After a successful connection, listTools() is called to populate the tool cache.
   *
   * @throws If the server is unreachable or the kh_ key is rejected.
   */
  async initialize(): Promise<void> {
    const mcpUrl = this.config.mcpServerUrl || 'https://app.keeperhub.com/mcp';
    clientLogger.info(`[MCPClient] Connecting to ${mcpUrl}...`);

    const transport = new SSEClientTransport(new URL(mcpUrl), {
      // eventSourceInit carries headers for the initial SSE connection
      eventSourceInit: {
        headers: {
          'Authorization': `Bearer ${this.config.apiKey}`,
        },
      } as any,
      // requestInit carries headers for subsequent POST requests
      requestInit: {
        headers: {
          'Authorization': `Bearer ${this.config.apiKey}`,
        },
      },
    });

    // This throws a real SDK error if the connection is refused or the key rejected
    await this.client.connect(transport);
    this.isInitialized = true;
    clientLogger.info('[MCPClient] SSE connection established.');

    // Populate the tool cache immediately after connection
    await this._refreshToolCache();
  }

  /**
   * Fetches the current list of tools from the KeeperHub MCP server.
   * Returns the real tool list; never a hardcoded or invented list.
   *
   * @throws If not connected.
   */
  async getTools(): Promise<any[]> {
    this._assertInitialized('getTools');
    await this._refreshToolCache();
    return this.cachedTools;
  }

  /**
   * Invokes a KeeperHub MCP tool with the given arguments.
   *
   * The response is the raw MCP SDK result — no field invention, no fallbacks.
   * If the tool call fails, the SDK error propagates directly to the caller.
   *
   * @param toolName - Exact tool name as listed by the MCP server.
   * @param args     - Arguments as required by the tool's input schema.
   * @returns The raw MCP CallToolResult.
   * @throws If not connected or if the tool call fails.
   */
  async executeTool(toolName: string, args: Record<string, unknown>): Promise<any> {
    this._assertInitialized('executeTool');

    clientLogger.info(`[MCPClient] → callTool("${toolName}")`);

    const result = await this.client.callTool({
      name: toolName,
      arguments: args,
    });

    clientLogger.info(`[MCPClient] ← callTool("${toolName}") completed.`);
    return result;
  }

  // ─── Private Helpers ────────────────────────────────────────────────────────

  private async _refreshToolCache(): Promise<void> {
    const response = await this.client.listTools();
    this.cachedTools = response.tools;
    clientLogger.info(`[MCPClient] Tool cache refreshed: ${this.cachedTools.map((t: any) => t.name).join(', ')}`);
  }

  private _assertInitialized(callerName: string): void {
    if (!this.isInitialized) {
      throw new Error(
        `[MCPClient] ${callerName}() called before initialize(). ` +
        'Call connectMCP() on KeeperHubClient first.'
      );
    }
  }
}
