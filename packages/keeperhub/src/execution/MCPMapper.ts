import { SupportedAction } from "../types";
import { clientLogger } from "../utils/logger";

export class MCPMapper {
  static findMatchingTool(actionType: string, availableTools: any[]): any | null {
    if (!actionType) return null;
    
    // 1. Attempt exact name match
    const exactMatch = availableTools.find(tool => tool.name.toLowerCase() === actionType.toLowerCase());
    if (exactMatch) return exactMatch;

    // 2. Attempt capability match (e.g., action 'swap' matches tool with capability 'swap')
    const capabilityMatch = availableTools.find(tool => 
      tool.capabilities.some(cap => cap.toLowerCase() === actionType.toLowerCase())
    );
    if (capabilityMatch) return capabilityMatch;

    clientLogger.warn(`No matching MCP tool found for action type: ${actionType}`);
    return null;
  }
}
