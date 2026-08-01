/**
 * secureConfig — Validated KeeperHub secrets for the HTTP request wrapper.
 *
 * Reads ONLY from environment variables. No wallet.json fallback.
 * Throws on startup if KEEPERHUB_ORG_API_KEY is absent.
 */
declare var process: { env: Record<string, string | undefined> };

export interface SecureKeeperHubConfig {
  orgApiKey:    string;  // kh_...
  webhookKey?:  string;  // wfb_... (optional — only for webhook endpoints)
  baseUrl:      string;
  mcpServerUrl: string;
  timeoutMs:    number;
}

let cachedConfig: SecureKeeperHubConfig | null = null;

export function loadSecureConfig(): SecureKeeperHubConfig {
  if (cachedConfig) return cachedConfig;

  const orgApiKey = process.env.KEEPERHUB_ORG_API_KEY;
  if (!orgApiKey || orgApiKey.trim() === '') {
    throw new Error(
      '[secureConfig] KEEPERHUB_ORG_API_KEY is not set. ' +
      'This is a required secret for all organization-scoped KeeperHub requests.'
    );
  }

  cachedConfig = {
    orgApiKey,
    webhookKey:   process.env.KEEPERHUB_WEBHOOK_KEY,
    baseUrl:      process.env.KEEPERHUB_BASE_URL    || 'https://app.keeperhub.com',
    mcpServerUrl: process.env.KEEPERHUB_MCP_SERVER  || 'https://app.keeperhub.com/mcp',
    timeoutMs:    parseInt(process.env.KEEPERHUB_TIMEOUT || '30000', 10),
  };

  return cachedConfig;
}

export function resetConfigCache(): void {
  cachedConfig = null;
}
