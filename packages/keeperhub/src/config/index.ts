import { KeeperHubConfig } from "../types";

declare var process: { env: Record<string, string | undefined> };

/**
 * Loads the KeeperHub package configuration from environment variables.
 *
 * KEEPERHUB_ORG_API_KEY is required. All other values have sensible defaults
 * pointing at the production KeeperHub endpoints.
 *
 * This function does NOT read from wallet.json, does NOT fall back to empty
 * strings, and does NOT accept "dummy" or placeholder values.
 *
 * @throws If KEEPERHUB_ORG_API_KEY is not set.
 */
export const loadConfig = (): KeeperHubConfig => {
  const apiKey = process.env.KEEPERHUB_ORG_API_KEY;

  if (!apiKey || apiKey.trim() === '') {
    throw new Error(
      '[keeperhub/config] KEEPERHUB_ORG_API_KEY is not set. ' +
      'This key is required for all KeeperHub MCP and API operations. ' +
      'Obtain it from app.keeperhub.com and set it in your environment.'
    );
  }

  return {
    baseUrl:      process.env.KEEPERHUB_BASE_URL    || 'https://app.keeperhub.com',
    apiKey,
    network:      process.env.KEEPERHUB_NETWORK     || 'ethereum',
    mcpServerUrl: process.env.KEEPERHUB_MCP_SERVER  || 'https://app.keeperhub.com/mcp',
    timeoutMs:         parseInt(process.env.KEEPERHUB_TIMEOUT       || '30000', 10),
    retryLimit:        parseInt(process.env.KEEPERHUB_RETRY_LIMIT   || '3',     10),
    environment:       (process.env.NODE_ENV as any) || 'production',
    submissionTimeoutMs:    parseInt(process.env.SUBMISSION_TIMEOUT_MS    || '15000', 10),
    confirmationTimeoutMs:  parseInt(process.env.CONFIRMATION_TIMEOUT_MS  || '30000', 10),
    finalizationTimeoutMs:  parseInt(process.env.FINALIZATION_TIMEOUT_MS  || '60000', 10),
  };
};
